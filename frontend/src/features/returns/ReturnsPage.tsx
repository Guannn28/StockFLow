import { useApp } from '../../app/state';
import { Button, Link, List, Metrics, Status, Title } from '../../components/ui';
import { doc, sum, types } from '../../lib/model';

export function ReturnsPage() {
  const { data, w, warehouse, rows } = useApp();
  const list = data.receipts.filter((r) => r.warehouseId === w && doc(r).startsWith('RT-'));
  return (
    <>
      <Title name="Retur" hint={warehouse.name + ' · Pengembalian pelanggan dan pemasok'}>
        <Button to="retout">Ke pemasok</Button>
        <Button primary to="retin">
          Dari pelanggan
        </Button>
      </Title>
      <Metrics
        items={[
          ['Dari pelanggan', list.filter((x) => x.type === 'RECEIPT').length],
          ['Ke pemasok', list.filter((x) => x.type === 'ISSUE').length],
          ['Karantina', sum(rows, (x) => x.blocked), 'unit'],
          ['Selesai', list.length, 'retur'],
        ]}
      />
      <List
        title="Riwayat retur"
        items={list}
        filters={[['Semua jenis', (x) => types[x.type]]]}
        cols={['Nomor retur', 'Mitra', 'Jenis', 'Alasan', 'Jumlah', 'Status']}
        row={(x) => [
          <Link to={'receipt/' + x.id}>{doc(x)}</Link>,
          x.party,
          x.type === 'RECEIPT' ? 'Pelanggan' : 'Pemasok',
          x.reference,
          x.quantity,
          <Status value="Selesai" />,
        ]}
      />
    </>
  );
}
