import { status } from './status';
import { useState } from 'react';
import { go, useApp } from '../../app/state';
import { Button, Details, Field, Head, Select, Status, Summary, Title, useSubmit } from '../../components/ui';
import { active, log, nextId, type Product } from '../../lib/model';
import { check } from '../../lib/demo';
import { api } from '../../lib/api';

export function ProductFormPage() {
  const { data, w, id, user, local, refresh, save, toast, warehouse } = useApp();
  const p = data.products.find((x) => x.id === +id);
  const [sku, setSku] = useState(p?.sku || ''),
    [name, setName] = useState(p?.name || ''),
    [unit, setUnit] = useState(p?.unit || '');
  const locked = local && data.receipts.some((r) => r.productId === p?.id);
  const form = useSubmit(async (f) => {
    const payload = {
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      unit: unit.trim(),
      categoryId: +f.categoryId,
      active: f.active !== 'false',
    };
    check(payload.sku && payload.name && payload.unit, 'Isi SKU, nama, dan satuan.');
    let productId = p?.id || 0;
    if (local)
      save((d) => {
        check(
          !d.products.some((x) => x.id !== productId && (x.sku === payload.sku || x.barcode === f.barcode)),
          'SKU atau kode batang sudah terpakai.',
        );
        check(
          payload.active || !d.lots.some((x) => x.productId === productId && x.quantity),
          'Saldo produk harus nol sebelum diarsipkan.',
        );
        check(
          payload.active || !d.orders.some((o) => !o.receiptId && o.productId === productId),
          'Selesaikan pesanan produk ini sebelum mengarsipkan.',
        );
        const row = d.products.find((x) => x.id === productId);
        productId = row?.id || nextId(d.products);
        const product = { ...payload, id: productId, barcode: f.barcode, pack: +f.pack, vendor: f.vendor };
        if (row) Object.assign(row, product);
        else d.products.push(product);
        const s = d.stocks.find((x) => x.warehouseId === w && x.productId === productId);
        if (s) s.minimum = +f.min;
        else d.stocks.push({ warehouseId: w, productId, minimum: +f.min, quantity: 0 });
        log(d, user, row ? 'Ubah produk' : 'Tambah produk', product.sku, p?.name, product.name);
      });
    else {
      const result = await api<Product>('products' + (p ? '/' + p.id : ''), payload, p ? 'PATCH' : 'POST');
      productId = result.id;
      await refresh();
    }
    toast('Produk disimpan');
    go('detail/' + productId);
  });
  if (!data.categories.length)
    return (
      <div className="panel">
        <h2>Siapkan kategori produk</h2>
        <Button to="cats/new">Buka kategori</Button>
      </div>
    );
  return (
    <>
      <Title name={p ? 'Ubah produk' : 'Tambah produk'} hint={'Identitas produk · ' + warehouse.name}>
        <Button to="products" icon="arrow_left">
          Kembali
        </Button>
      </Title>
      <form className="split" onSubmit={form.submit}>
        <section className="panel">
          <Head title="Informasi produk">
            <Status value={p ? status(p) : 'Draf'} />
          </Head>
          <div className="fields">
            <Field
              label="SKU"
              readOnly={locked}
              value={sku}
              maxLength={100}
              onChange={(e) => setSku(e.target.value)}
            />
            <Field
              label="Nama produk"
              maxLength={200}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Select
              label="Kategori"
              name="categoryId"
              initial={p?.categoryId}
              options={data.categories.map((c) => [c.id, c.name])}
            />
            <Field
              label="Satuan dasar"
              value={unit}
              readOnly={locked}
              onChange={(e) => setUnit(e.target.value)}
            />
            {local && (
              <>
                <Field label="Kode batang" name="barcode" defaultValue={p?.barcode} />
                <Field label="Isi per karton" name="pack" type="number" min={1} defaultValue={p?.pack || 1} />
                <Field
                  label="Stok minimum"
                  name="min"
                  type="number"
                  min={0}
                  defaultValue={
                    data.stocks.find((s) => s.productId === p?.id && s.warehouseId === w)?.minimum || 0
                  }
                />
                <Select
                  label="Pemasok utama"
                  name="vendor"
                  initial={p?.vendor}
                  options={data.vendors.filter(active).map((x) => x.name)}
                />
              </>
            )}
            {p && (
              <Select
                label="Status"
                name="active"
                initial={String(p.active)}
                options={[
                  ['true', 'Aktif'],
                  ['false', 'Arsip'],
                ]}
              />
            )}
          </div>
          <p className="inset">
            SKU dan satuan terkunci setelah mutasi pertama. Stok awal dicatat melalui barang masuk.
          </p>
        </section>
        <Summary {...form} title="Pratinjau produk" action="Simpan produk" cancel="products">
          <Details
            items={[
              ['SKU', sku || '—'],
              ['Nama', name || '—'],
              ['Satuan', unit || '—'],
            ]}
          />
        </Summary>
      </form>
    </>
  );
}
