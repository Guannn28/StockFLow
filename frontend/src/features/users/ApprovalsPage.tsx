import { useApp } from '../../app/state';
import { Button, Link, List, Metrics, Status, Title } from '../../components/ui';
import { date, signed, sum } from '../../lib/model';

export function ApprovalsPage() {
  const { data, w } = useApp();
  const list = data.adjustments.filter((x) => x.warehouseId === w);
  const pending = list.filter((x) => x.status === 'Menunggu');
  return (
    <>
      <Title name="Persetujuan" hint="Periksa bukti sebelum mengubah saldo persediaan.">
        {pending.length > 0 && (
          <Button primary to={'review/' + pending[0].code}>
            Tinjau berikutnya
          </Button>
        )}
      </Title>
      <Metrics
        items={[
          ['Menunggu', pending.length],
          ['Disetujui', list.filter((x) => x.status === 'Disetujui').length],
          ['Ditolak', list.filter((x) => x.status === 'Ditolak').length],
          ['Dampak tertunda', signed(sum(pending, (x) => x.delta)), 'unit'],
        ]}
      />
      <List
        title="Permintaan koreksi"
        items={list}
        filters={[['Semua status', (x) => x.status]]}
        cols={['Dokumen', 'Produk', 'Pengaju', 'Selisih', 'Tanggal', 'Status', 'Tindakan']}
        row={(x) => [
          x.code,
          data.products.find((p) => p.id === x.productId)?.name,
          x.actor,
          signed(x.delta),
          date(x.date),
          <Status value={x.status} />,
          <Link to={'review/' + x.code}>{x.status === 'Menunggu' ? 'Tinjau' : 'Detail'}</Link>,
        ]}
      />
    </>
  );
}
