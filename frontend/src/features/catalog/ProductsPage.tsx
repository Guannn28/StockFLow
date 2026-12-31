import { go, useApp } from '../../app/state';
import { Button, Link, List, Status, Title } from '../../components/ui';
import { type Product } from '../../lib/model';
import { status } from './status';

export function ProductsPage() {
  const { data, manager, local, w } = useApp();
  const category = (p: Product) => data.categories.find((c) => c.id === p.categoryId)?.name || '—';
  return (
    <>
      <Title name="Data master" hint="Kelola identitas produk dan relasi bisnis.">
        {manager && (
          <Button primary icon="plus" onClick={() => go('edit')}>
            Tambah produk
          </Button>
        )}
      </Title>
      <List
        title="Daftar produk"
        items={data.products}
        cols={[
          'Produk / SKU',
          'Kategori',
          ...(local ? ['Kode batang'] : []),
          'Satuan',
          'Minimum',
          'Status',
          '',
        ]}
        filters={[
          ['Semua kategori', category],
          ['Semua status', status],
        ]}
        row={(x) => [
          <>
            <Link to={'detail/' + x.id}>{x.name}</Link>
            <small>{x.sku}</small>
          </>,
          category(x),
          ...(local ? [x.barcode] : []),
          x.unit,
          data.stocks.find((s) => s.productId === x.id && s.warehouseId === w)?.minimum || 0,
          <Status value={status(x)} />,
          manager ? <Link to={'edit/' + x.id}>Ubah</Link> : <Link to={'detail/' + x.id}>Detail</Link>,
        ]}
      />
    </>
  );
}
