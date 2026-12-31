import { useApp } from '../../app/state';
import { Button, Link, List, Metrics, Status, Title } from '../../components/ui';
import { date, daysLeft, sum } from '../../lib/model';

export function BatchesPage() {
  const { rows, id, prefs } = useApp();
  const lots = rows
    .flatMap((p) => p.places.map((l) => ({ ...l, sku: p.sku, name: p.name, left: daysLeft(l.expiry) })))
    .sort((a, b) => a.left - b.left);
  const count = (n: number) =>
    new Set(lots.filter((l) => l.left >= 0 && l.left <= n).map((l) => l.batch)).size;
  return (
    <>
      <Title name="Batch & kedaluwarsa" hint="Dahulukan batch dengan tanggal kedaluwarsa terdekat.">
        <Button to="stock">Lihat stok</Button>
      </Title>
      <Metrics
        items={[
          ['Dalam 30 hari', count(30), 'batch'],
          ['Dalam 7 hari', count(7), 'batch'],
          ['Kedaluwarsa', new Set(lots.filter((l) => l.left < 0).map((l) => l.batch)).size, 'batch'],
          [
            'Perlu diperiksa',
            sum(
              lots.filter((l) => l.left <= prefs.expiry),
              (l) => l.quantity,
            ),
            'unit',
          ],
        ]}
      />
      <List
        title={id === 'soon' ? 'Batch yang perlu diperiksa' : 'Batch per lokasi'}
        items={id === 'soon' ? lots.filter((l) => l.left <= prefs.expiry) : lots}
        filters={[['Semua zona', (l) => l.bin[0]]]}
        cols={['Batch', 'Produk', 'Lokasi', 'Jumlah', 'Kedaluwarsa', 'Sisa waktu', 'Status']}
        numeric={[3]}
        row={(l) => [
          l.batch,
          <>
            <Link to={'detail/' + l.productId}>{l.name}</Link>
            <small>{l.sku}</small>
          </>,
          l.bin,
          l.quantity,
          date(l.expiry),
          l.left + ' hari',
          <Status value={l.left < 0 ? 'Kedaluwarsa' : l.left <= prefs.expiry ? 'Periksa' : 'Aman'} />,
        ]}
        tools={id === 'soon' ? <Link to="batch">Semua batch</Link> : null}
      />
    </>
  );
}
