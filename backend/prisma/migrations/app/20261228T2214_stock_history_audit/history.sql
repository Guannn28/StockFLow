CREATE FUNCTION public.sf_apply_transaction() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE
  location_id integer;
  previous integer;
  change integer;
BEGIN
  PERFORM 1 FROM "User" WHERE id = NEW."actorId" AND active
    AND (role IN ('ADMIN', 'MANAGER') OR
         (NEW.type IN ('RECEIPT', 'ISSUE', 'TRANSFER') AND NEW."originalId" IS NULL))
    FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Akses ditolak' USING ERRCODE = '42501';
  END IF;

  PERFORM 1 FROM "Product" WHERE id = NEW."productId" AND active FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produk tidak aktif' USING ERRCODE = '23514';
  END IF;

  IF NEW."originalId" IS NOT NULL AND NOT EXISTS (
    SELECT FROM "InventoryTransaction" original
    WHERE original.id = NEW."originalId" AND original."productId" = NEW."productId"
      AND ((NEW.type = 'ADJUSTMENT' AND original.type <> 'TRANSFER'
            AND original."warehouseId" = NEW."warehouseId")
        OR (NEW.type = 'TRANSFER' AND original.type = 'TRANSFER'
            AND original."warehouseId" = NEW."destinationId"
            AND original."destinationId" = NEW."warehouseId"))
      AND EXISTS (SELECT FROM "StockMovement" WHERE "transactionId" = original.id)
  ) THEN
    RAISE EXCEPTION 'Referensi koreksi tidak sesuai' USING ERRCODE = '23514';
  END IF;

  -- Opposite transfers take the same locks in the same order, including new pairs.
  FOR location_id IN
    SELECT w FROM unnest(ARRAY[NEW."warehouseId", NEW."destinationId"]) w
    WHERE w IS NOT NULL ORDER BY w
  LOOP
    PERFORM 1 FROM "Warehouse" WHERE id = location_id AND active FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Gudang tidak aktif' USING ERRCODE = '23514';
    END IF;

    INSERT INTO "Stock" ("productId", "warehouseId") VALUES (NEW."productId", location_id)
    ON CONFLICT DO NOTHING;
    SELECT quantity INTO STRICT previous FROM "Stock"
    WHERE "productId" = NEW."productId" AND "warehouseId" = location_id FOR UPDATE;

    IF NEW.type = 'COUNT' AND NEW."expectedQuantity" <> previous THEN
      RAISE EXCEPTION 'Saldo berubah menjadi %. Periksa ulang opname.', previous USING ERRCODE = '23514';
    END IF;
    change := CASE
      WHEN NEW.type = 'COUNT' THEN NEW.quantity - previous
      WHEN NEW.type IN ('RECEIPT', 'ADJUSTMENT') OR location_id = NEW."destinationId" THEN NEW.quantity
      ELSE -NEW.quantity
    END;
    IF previous + change < 0 THEN
      RAISE EXCEPTION 'Saldo tidak cukup. Saldo saat ini %.', previous USING ERRCODE = '23514';
    END IF;

    UPDATE "Stock" SET quantity = previous + change
    WHERE "productId" = NEW."productId" AND "warehouseId" = location_id;
    INSERT INTO "StockMovement"
      ("transactionId", "productId", "warehouseId", "balanceBefore", delta, "balanceAfter")
    VALUES (NEW.id, NEW."productId", location_id, previous, change, previous + change);
  END LOOP;
  RETURN NEW;
END;
$$;

-- next statement
CREATE TRIGGER sf_apply AFTER INSERT ON public."InventoryTransaction"
FOR EACH ROW EXECUTE FUNCTION public.sf_apply_transaction();

-- next statement
CREATE FUNCTION public.sf_protect_history() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME = 'Stock' THEN
    IF NEW.quantity = (CASE WHEN TG_OP = 'INSERT' THEN 0 ELSE OLD.quantity END)
       OR pg_trigger_depth() > 1 THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Ubah saldo lewat transaksi stok' USING ERRCODE = '23514';
  END IF;
  IF TG_TABLE_NAME = 'StockMovement' AND TG_OP = 'INSERT' AND pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Riwayat tidak dapat diubah' USING ERRCODE = '23514';
END;
$$;

-- next statement
CREATE TRIGGER sf_receipt_lock BEFORE UPDATE OR DELETE ON public."InventoryTransaction"
FOR EACH ROW EXECUTE FUNCTION public.sf_protect_history();

-- next statement
CREATE TRIGGER sf_movement_lock BEFORE INSERT OR UPDATE OR DELETE ON public."StockMovement"
FOR EACH ROW EXECUTE FUNCTION public.sf_protect_history();

-- next statement
CREATE TRIGGER sf_stock_lock BEFORE INSERT OR UPDATE OF quantity ON public."Stock"
FOR EACH ROW EXECUTE FUNCTION public.sf_protect_history();

-- next statement
CREATE TRIGGER sf_audit_lock BEFORE UPDATE OR DELETE ON public."AuditLog"
FOR EACH ROW EXECUTE FUNCTION public.sf_protect_history();

-- next statement
CREATE FUNCTION public.sf_guard_catalog() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF TG_TABLE_NAME = 'Product' THEN
    IF (NEW.sku, NEW.unit) IS DISTINCT FROM (OLD.sku, OLD.unit)
       AND EXISTS (SELECT FROM "StockMovement" WHERE "productId" = OLD.id) THEN
      RAISE EXCEPTION 'SKU dan satuan sudah terkunci' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF NOT NEW.active AND EXISTS (
    SELECT FROM "Stock" WHERE quantity <> 0
      AND CASE WHEN TG_TABLE_NAME = 'Product' THEN "productId" ELSE "warehouseId" END = OLD.id
  ) THEN
    RAISE EXCEPTION 'Saldo harus nol sebelum pengarsipan' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

-- next statement
CREATE TRIGGER sf_product_guard BEFORE UPDATE OF active, sku, unit ON public."Product"
FOR EACH ROW EXECUTE FUNCTION public.sf_guard_catalog();

-- next statement
CREATE TRIGGER sf_warehouse_guard BEFORE UPDATE OF active ON public."Warehouse"
FOR EACH ROW EXECUTE FUNCTION public.sf_guard_catalog();

-- next statement
CREATE FUNCTION public.sf_validate_audit() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  allowed text[];
  snapshot json;
BEGIN
  allowed := CASE
    WHEN NEW."userId" IS NOT NULL THEN ARRAY['name','email','active','role']
    WHEN NEW."categoryId" IS NOT NULL THEN ARRAY['name']
    WHEN NEW."productId" IS NOT NULL THEN ARRAY['sku','name','unit','categoryId','active']
    WHEN NEW."warehouseId" IS NOT NULL THEN ARRAY['code','name','active']
    ELSE ARRAY['minimum']
  END;
  FOREACH snapshot IN ARRAY ARRAY[NEW."before", NEW."after"] LOOP
    IF snapshot IS NULL THEN CONTINUE; END IF;
    IF json_typeof(snapshot) <> 'object' OR snapshot::jsonb = '{}'::jsonb THEN
      RAISE EXCEPTION 'Nilai audit harus berupa objek berisi perubahan' USING ERRCODE = '23514';
    END IF;
    IF EXISTS (SELECT FROM json_each(snapshot)
               WHERE key <> ALL(allowed) OR json_typeof(value) IN ('object', 'array')) THEN
      RAISE EXCEPTION 'Kolom audit tidak diizinkan' USING ERRCODE = '23514';
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;

-- next statement
CREATE TRIGGER sf_audit_values BEFORE INSERT ON public."AuditLog"
FOR EACH ROW EXECUTE FUNCTION public.sf_validate_audit();

-- next statement
CREATE FUNCTION public.sf_post_transaction(
  request_id text, actor_id integer, kind text, product_id integer, warehouse_id integer,
  amount integer, reason text, destination_id integer DEFAULT NULL,
  expected_quantity integer DEFAULT NULL, original_id integer DEFAULT NULL, note text DEFAULT NULL
) RETURNS integer LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE
  receipt_id integer;
BEGIN
  INSERT INTO "InventoryTransaction" (
    "requestId", "actorId", type, "productId", "warehouseId", quantity, reference,
    "destinationId", "expectedQuantity", "originalId", notes
  ) VALUES (
    request_id, actor_id, kind, product_id, warehouse_id, amount, reason,
    destination_id, expected_quantity, original_id, note
  ) ON CONFLICT ("requestId") DO NOTHING RETURNING id INTO receipt_id;
  IF FOUND THEN RETURN receipt_id; END IF;

  -- A second statement sees the winning receipt after a concurrent insert commits.
  SELECT id INTO receipt_id FROM "InventoryTransaction"
  WHERE "requestId" = request_id
    AND ("actorId", type, "productId", "warehouseId", quantity, reference,
         "destinationId", "expectedQuantity", "originalId", notes)
    IS NOT DISTINCT FROM
        (actor_id, kind, product_id, warehouse_id, amount, reason,
         destination_id, expected_quantity, original_id, note);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ID permintaan sudah dipakai dengan isi berbeda' USING ERRCODE = '23505';
  END IF;
  RETURN receipt_id;
END;
$$;

-- next statement
CREATE FUNCTION public.sf_log_catalog() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE
  actor integer := nullif(current_setting('stockflow.actor_id', true), '')::integer;
  prev jsonb;
  curr jsonb;
BEGIN
  -- Seeding and maintenance have no signed-in actor. Application writes set it locally.
  IF actor IS NULL THEN RETURN NEW; END IF;
  IF TG_TABLE_NAME = 'Stock' THEN
    IF TG_OP = 'INSERT' AND NEW.minimum = 0 THEN RETURN NEW; END IF;
    IF TG_OP = 'UPDATE' THEN prev := jsonb_build_object('minimum', OLD.minimum); END IF;
    curr := jsonb_build_object('minimum', NEW.minimum);
    IF prev IS DISTINCT FROM curr THEN
      INSERT INTO "AuditLog" ("actorId", action, "stockProductId", "stockWarehouseId", "before", "after")
      VALUES (actor, 'SET_MINIMUM', NEW."productId", NEW."warehouseId", prev, curr);
    END IF;
  ELSE
    IF TG_OP = 'UPDATE' THEN prev := to_jsonb(OLD) - 'id' - 'passwordHash'; END IF;
    curr := to_jsonb(NEW) - 'id' - 'passwordHash';
    IF prev IS DISTINCT FROM curr OR (TG_TABLE_NAME = 'User' AND OLD IS DISTINCT FROM NEW) THEN
      INSERT INTO "AuditLog" ("actorId", action, "userId", "categoryId", "productId", "warehouseId", "before", "after")
      VALUES (actor, CASE WHEN TG_OP = 'INSERT' THEN 'CREATE'
                          WHEN prev = curr THEN 'PASSWORD_CHANGE' ELSE 'UPDATE' END,
              CASE WHEN TG_TABLE_NAME = 'User' THEN NEW.id END,
              CASE WHEN TG_TABLE_NAME = 'Category' THEN NEW.id END,
              CASE WHEN TG_TABLE_NAME = 'Product' THEN NEW.id END,
              CASE WHEN TG_TABLE_NAME = 'Warehouse' THEN NEW.id END, prev, curr);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- next statement
CREATE TRIGGER sf_user_audit AFTER INSERT OR UPDATE ON public."User"
FOR EACH ROW EXECUTE FUNCTION public.sf_log_catalog();

-- next statement
CREATE TRIGGER sf_category_audit AFTER INSERT OR UPDATE ON public."Category"
FOR EACH ROW EXECUTE FUNCTION public.sf_log_catalog();

-- next statement
CREATE TRIGGER sf_product_audit AFTER INSERT OR UPDATE ON public."Product"
FOR EACH ROW EXECUTE FUNCTION public.sf_log_catalog();

-- next statement
CREATE TRIGGER sf_warehouse_audit AFTER INSERT OR UPDATE ON public."Warehouse"
FOR EACH ROW EXECUTE FUNCTION public.sf_log_catalog();

-- next statement
CREATE TRIGGER sf_minimum_audit AFTER INSERT OR UPDATE OF minimum ON public."Stock"
FOR EACH ROW EXECUTE FUNCTION public.sf_log_catalog();
