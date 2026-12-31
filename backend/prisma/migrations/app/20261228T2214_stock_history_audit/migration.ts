#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/46f07758e2d5710fd6c9e18c49af0b4a26e8c79fafd17d295ab4da719f5c29e5/contract';
import startContract from '../../snapshots/46f07758e2d5710fd6c9e18c49af0b4a26e8c79fafd17d295ab4da719f5c29e5/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/de5f089f11164b12ef285844006ee1eba22cf5294ae26753271afa956c5fa5af/contract';
import endContract from '../../snapshots/de5f089f11164b12ef285844006ee1eba22cf5294ae26753271afa956c5fa5af/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  primaryKey,
  rawSql,
  sql,
} from '@prisma/orm-postgres/migration';
import { readFileSync } from 'node:fs';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'AuditLog',
        columns: [
          col('action', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('actorId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('after', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('before', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('categoryId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('productId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('stockProductId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('stockWarehouseId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('userId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('warehouseId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'audit_one_target_5ba7e52e',
            sql`num_nonnulls("userId", "categoryId", "productId", "warehouseId", "stockProductId") = 1 AND ("stockProductId" IS NULL) = ("stockWarehouseId" IS NULL)`,
          ),
          checkExpression(
            'audit_values_b751f6ce',
            sql`btrim(action) <> '' AND ("before" IS NOT NULL OR "after" IS NOT NULL)`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'InventoryTransaction',
        columns: [
          col('actorId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('destinationId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('expectedQuantity', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('originalId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('productId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('quantity', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('reference', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('requestId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('warehouseId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'InventoryTransaction_type_check_94fcdf5a',
            sql`"type" IN ('RECEIPT', 'ISSUE', 'TRANSFER', 'DAMAGE', 'COUNT', 'ADJUSTMENT')`,
          ),
          checkExpression(
            'correction_link_4d05f6eb',
            sql`(type <> 'ADJUSTMENT' OR "originalId" IS NOT NULL) AND ("originalId" IS NULL OR (type IN ('ADJUSTMENT', 'TRANSFER') AND "originalId" <> id))`,
          ),
          checkExpression(
            'count_snapshot_8dce2527',
            sql`(type = 'COUNT') = ("expectedQuantity" IS NOT NULL) AND coalesce("expectedQuantity", 0) >= 0`,
          ),
          checkExpression(
            'receipt_required_b346a007',
            sql`btrim("requestId") <> '' AND btrim(reference) <> ''`,
          ),
          checkExpression(
            'transaction_quantity_6e26adcb',
            sql`(type IN ('RECEIPT', 'ISSUE', 'TRANSFER', 'DAMAGE') AND quantity > 0) OR (type = 'COUNT' AND quantity >= 0) OR (type = 'ADJUSTMENT' AND quantity <> 0)`,
          ),
          checkExpression(
            'transfer_route_0f4711f6',
            sql`(type = 'TRANSFER') = ("destinationId" IS NOT NULL) AND "destinationId" IS DISTINCT FROM "warehouseId"`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'StockMovement',
        columns: [
          col('balanceAfter', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('balanceBefore', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('delta', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('productId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('transactionId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('warehouseId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['transactionId', 'warehouseId']),
          checkExpression(
            'movement_balance_df076738',
            sql`"balanceBefore" >= 0 AND "balanceAfter" >= 0 AND delta = "balanceAfter" - "balanceBefore"`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'InventoryTransaction',
        constraint: 'InventoryTransaction_requestId_key',
        columns: ['requestId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_actorId_createdAt_idx_0e9f1adf',
        columns: ['actorId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_actorId_idx_a58f6b4b',
        columns: ['actorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_categoryId_idx_15c304f2',
        columns: ['categoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_createdAt_id_idx_3855cff1',
        columns: ['createdAt', 'id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_productId_idx_5858600a',
        columns: ['productId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_stockProductId_stockWarehouseId_idx_8d226aa8',
        columns: ['stockProductId', 'stockWarehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryTransaction',
        index: 'InventoryTransaction_actorId_createdAt_idx_0e9f1adf',
        columns: ['actorId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryTransaction',
        index: 'InventoryTransaction_actorId_idx_a58f6b4b',
        columns: ['actorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryTransaction',
        index: 'InventoryTransaction_createdAt_id_idx_3855cff1',
        columns: ['createdAt', 'id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryTransaction',
        index: 'InventoryTransaction_destinationId_idx_1646ee5c',
        columns: ['destinationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryTransaction',
        index: 'InventoryTransaction_originalId_idx_e43546a7',
        columns: ['originalId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryTransaction',
        index: 'InventoryTransaction_productId_createdAt_idx_58d1a09b',
        columns: ['productId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryTransaction',
        index: 'InventoryTransaction_productId_idx_5858600a',
        columns: ['productId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryTransaction',
        index: 'InventoryTransaction_type_createdAt_idx_00d94001',
        columns: ['type', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryTransaction',
        index: 'InventoryTransaction_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StockMovement',
        index: 'StockMovement_productId_warehouseId_idx_5e999788',
        columns: ['productId', 'warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StockMovement',
        index: 'StockMovement_transactionId_idx_d3180832',
        columns: ['transactionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StockMovement',
        index: 'StockMovement_warehouseId_productId_transactionId_idx_941962a8',
        columns: ['warehouseId', 'productId', 'transactionId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AuditLog',
        foreignKey: {
          name: 'AuditLog_actorId_fkey',
          columns: ['actorId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AuditLog',
        foreignKey: {
          name: 'AuditLog_categoryId_fkey',
          columns: ['categoryId'],
          references: { schema: 'public', table: 'Category', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AuditLog',
        foreignKey: {
          name: 'AuditLog_productId_fkey',
          columns: ['productId'],
          references: { schema: 'public', table: 'Product', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AuditLog',
        foreignKey: {
          name: 'AuditLog_stockProductId_stockWarehouseId_fkey',
          columns: ['stockProductId', 'stockWarehouseId'],
          references: { schema: 'public', table: 'Stock', columns: ['productId', 'warehouseId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AuditLog',
        foreignKey: {
          name: 'AuditLog_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AuditLog',
        foreignKey: {
          name: 'AuditLog_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'Warehouse', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'InventoryTransaction',
        foreignKey: {
          name: 'InventoryTransaction_actorId_fkey',
          columns: ['actorId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'InventoryTransaction',
        foreignKey: {
          name: 'InventoryTransaction_destinationId_fkey',
          columns: ['destinationId'],
          references: { schema: 'public', table: 'Warehouse', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'InventoryTransaction',
        foreignKey: {
          name: 'InventoryTransaction_originalId_fkey',
          columns: ['originalId'],
          references: { schema: 'public', table: 'InventoryTransaction', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'InventoryTransaction',
        foreignKey: {
          name: 'InventoryTransaction_productId_fkey',
          columns: ['productId'],
          references: { schema: 'public', table: 'Product', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'InventoryTransaction',
        foreignKey: {
          name: 'InventoryTransaction_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'Warehouse', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'StockMovement',
        foreignKey: {
          name: 'StockMovement_productId_warehouseId_fkey',
          columns: ['productId', 'warehouseId'],
          references: { schema: 'public', table: 'Stock', columns: ['productId', 'warehouseId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'StockMovement',
        foreignKey: {
          name: 'StockMovement_transactionId_fkey',
          columns: ['transactionId'],
          references: { schema: 'public', table: 'InventoryTransaction', columns: ['id'] },
        },
      }),
      rawSql({
        id: 'stockflow.history',
        label: 'Maintain stock balances and protect history',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Opening balances must be recorded as receipts',
          sql: 'SELECT NOT EXISTS (SELECT FROM public."Stock" WHERE quantity <> 0) AS result',
          params: [],
        }],
        execute: readFileSync(new URL('./history.sql', import.meta.url), 'utf8')
          .split('-- next statement')
          .map(sql => ({ description: sql.trim().split('\n')[0]!.trim(), sql: sql.trim(), params: [] })),
        postcheck: [{
          description: 'StockFlow posting function and history triggers are installed',
          sql: `SELECT count(*) = 13 AND to_regprocedure(
                  'public.sf_post_transaction(text,integer,text,integer,integer,integer,text,integer,integer,integer,text)'
                ) IS NOT NULL AS result FROM pg_trigger t
                JOIN pg_class c ON c.oid = t.tgrelid
                WHERE c.relnamespace = 'public'::regnamespace AND t.tgenabled = 'O'
                  AND t.tgname IN ('sf_apply', 'sf_receipt_lock', 'sf_movement_lock',
                    'sf_stock_lock', 'sf_product_guard', 'sf_warehouse_guard',
                    'sf_audit_lock', 'sf_audit_values', 'sf_user_audit', 'sf_category_audit',
                    'sf_product_audit', 'sf_warehouse_audit', 'sf_minimum_audit')`,
          params: [],
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
