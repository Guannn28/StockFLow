import { useState } from 'react';
import { useApp } from '../../app/state';
import { Button, Link, List, Metrics, Select, Status, Title } from '../../components/ui';
import { number, totals } from '../../lib/model';

export function StockPage() {
  const { rows, id, warehouse, data, local, manager } = useApp();
  const [status, choose] = useState(id === 'low' ? 'Perlu tindakan' : id);
  const t = totals(rows);
  const cat = (x: (typeof rows)[number]) => data.categories.find((c) => c.id === x.categoryId)?.name || '';
  return (
    <>
      <Title name="Persediaan" hint={'Saldo per SKU di Gudang ' + warehouse.name}>
        <Button to="ledger">Kartu stok</Button>
        <Button primary to="transfer">
          Transfer stok
        </Button>
      </Title>
      <Metrics
        items={
          local
            ? [
                ['Stok fisik', t.physical, 'unit'],
                ['Tersedia', t.available, 'unit'],
                ['Dialokasikan', t.held, 'unit'],
                ['Karantina', t.blocked, 'unit'],
              ]
            : [
                ['Produk aktif', rows.length, 'SKU'],
                ...['Tersedia', 'Menipis', 'Habis'].map(
                  (s) =>
                    [s, rows.filter((x) => x.status === s).length, 'SKU', 'stock/' + s] as [
                      string,
                      number,
                      string,
                      string,
                    ],
                ),
              ]
        }
      />
      <List
        title="Posisi stok"
        items={rows.filter(
          (x) => !status || (status === 'Perlu tindakan' ? x.status !== 'Tersedia' : x.status === status),
        )}
        search={(x) => x.name + ' ' + x.sku + ' ' + x.places.map((l) => l.bin).join(' ')}
        filters={[['Semua kategori', cat]]}
        tools={
          <div className="toolbar">
            <Select
              empty="Semua status"
              options={['Tersedia', 'Menipis', 'Habis', 'Perlu tindakan']}
              value={status}
              onChange={choose}
            />
          </div>
        }
        cols={[
          'Produk / SKU',
          ...(local ? ['Lokasi utama', 'Fisik', 'Alokasi', 'Karantina'] : ['Kategori']),
          'Tersedia',
          'Minimum',
          'Status',
          '',
        ]}
        numeric={local ? [2, 3, 4, 5, 6] : [2, 3]}
        row={(x) => [
          <>
            <Link to={'detail/' + x.id}>{x.name}</Link>
            <small>
              {x.sku} · {x.unit}
            </small>
          </>,
          ...(local ? [x.places[0]?.bin, number(x.physical), number(x.held), number(x.blocked)] : [cat(x)]),
          number(x.available),
          number(x.minimum),
          <Status value={x.status} />,
          <Link to={'ledger/' + x.id}>Riwayat</Link>,
        ]}
        empty={
          <>
            {status ? 'Tidak ada stok dengan status ini' : 'Belum ada produk aktif'}
            {manager && !rows.length && <Button to="edit">Tambah produk</Button>}
          </>
        }
      />
    </>
  );
}
