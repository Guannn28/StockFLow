import { useApp } from '../../app/state';
import {
  Button,
  Details,
  Failure,
  Field,
  Head,
  Link,
  Metrics,
  Status,
  Table,
  Title,
  useSubmit,
} from '../../components/ui';
import { log, number } from '../../lib/model';
import { api } from '../../lib/api';
import { status } from './status';

export function ProductDetailPage() {
  const { data, id, rows, manager, w, user, local, refresh, save, warehouse, toast } = useApp(),
    p = data.products.find((x) => x.id === +id),
    r = rows.find((x) => x.id === +id);
  const form = useSubmit(async (f) => {
    if (!r) return;
    if (local)
      save((d) => {
        const row = d.stocks.find((x) => x.warehouseId === w && x.productId === +id);
        if (row) row.minimum = +f.minimum;
        else d.stocks.push({ warehouseId: w, productId: +id, minimum: +f.minimum, quantity: 0 });
        log(d, user, 'Ubah stok minimum', r.sku, r.minimum, +f.minimum, w);
      });
    else {
      await api('stocks/' + id + '/' + w + '/minimum', { minimum: +f.minimum }, 'PUT');
      await refresh();
    }
    toast('Batas minimum disimpan');
  });
  if (!p) return <Button to="products">Semua produk</Button>;
  return (
    <>
      <Title name={p.name} hint={p.sku + ' · ' + warehouse.name}>
        <Button to="products">Semua produk</Button>
        <Button to={'ledger/' + id} primary>
          Kartu stok
        </Button>
      </Title>
      {r && (
        <Metrics
          items={[
            ['Stok fisik', r.physical, p.unit],
            ['Tersedia', r.available, p.unit],
            ['Dialokasikan', r.held, p.unit],
            ['Stok minimum', r.minimum, p.unit],
          ]}
        />
      )}
      <div className="columns">
        <section className="panel">
          <Head title="Identitas produk">{manager && <Link to={'edit/' + id}>Ubah produk</Link>}</Head>
          <Details
            items={[
              ['SKU', p.sku],
              ['Kategori', data.categories.find((c) => c.id === p.categoryId)?.name],
              ['Satuan dasar', p.unit],
              ['Status', <Status value={status(p)} />],
            ]}
          />
          {local && (
            <Details
              items={[
                ['Kode batang', p.barcode],
                ['Kemasan beli', p.pack + ' ' + p.unit + ' / karton'],
                ['Pemasok utama', p.vendor],
                ['Metode pengambilan', 'FEFO'],
              ]}
            />
          )}
        </section>
        <section className="panel">
          <h2>{warehouse.name}</h2>
          {manager && r && (
            <form onSubmit={form.submit} className="stack">
              <Field
                type="number"
                min={0}
                label={'Stok minimum (' + p.unit + ')'}
                name="minimum"
                defaultValue={r.minimum}
              />
              <Failure message={form.error} />
              <Button type="submit" disabled={form.busy}>
                Simpan minimum
              </Button>
            </form>
          )}
          {r && (
            <Button primary to={(local ? 'newpo' : 'incoming') + '/' + id}>
              Barang masuk
            </Button>
          )}
        </section>
      </div>
      {local && r && (
        <section className="panel">
          <h2>Lokasi penyimpanan</h2>
          <Table
            cols={['Lokasi', 'Batch', 'Fisik', 'Dialokasikan', 'Karantina']}
            rows={r.places.map((l) => [l.bin, l.batch, number(l.quantity), l.held, l.blocked])}
          />
        </section>
      )}
    </>
  );
}
