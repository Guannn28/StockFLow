import { labels, useApp } from '../../app/state';
import { Link, List, Metrics, Status } from '../../components/ui';
import { date, number, stages } from '../../lib/model';
import { flow } from './flow';

const caption: Record<string, string> = {
  receive: 'Terima',
  qc: 'Periksa',
  put: 'Tempatkan',
  pick: 'Ambil',
  pack: 'Kemas',
  ship: 'Kirim',
  received: 'Bukti',
  sent: 'Bukti',
};

export function OrderList({ incoming }: { incoming: boolean }) {
  const { w, data } = useApp();
  const items = data.orders.filter((x) => x.inbound === incoming && x.warehouseId === w);
  const steps = flow[incoming ? 0 : 1];
  return (
    <>
      <Metrics
        items={[
          ['Pesanan aktif', items.filter((x) => !x.receiptId).length, incoming ? 'PO' : 'SO'],
          ...steps
            .slice(0, 3)
            .map(
              (s) =>
                [stages[s], items.filter((x) => x.stage === s).length, '', s] as [
                  string,
                  number,
                  string,
                  string,
                ],
            ),
        ]}
      />
      <List
        title={labels[incoming ? 'po' : 'so']}
        items={items}
        cols={[
          incoming ? 'Nomor PO' : 'Nomor SO',
          incoming ? 'Pemasok' : 'Pelanggan',
          incoming ? 'Estimasi tiba' : 'Batas kirim',
          'Jumlah',
          incoming ? 'Diterima' : 'Kurir',
          'Tahap',
          'Tindakan',
        ]}
        filters={[['Semua status', (x) => stages[x.stage]]]}
        search={(x) => x.code + ' ' + x.partner + ' ' + data.products.find((p) => p.id === x.productId)?.sku}
        row={(o) => [
          o.code,
          o.partner,
          date(o.date) + (incoming ? '' : ' · ' + o.details.deadline?.replace(':', '.')),
          number(o.quantity),
          incoming ? (o.stage === 'receive' ? 0 : o.quantity) : o.details.courier,
          <Status value={stages[o.stage]} />,
          <Link to={o.stage + '/' + (o.receiptId || o.code)}>{caption[o.stage]}</Link>,
        ]}
      />
    </>
  );
}
