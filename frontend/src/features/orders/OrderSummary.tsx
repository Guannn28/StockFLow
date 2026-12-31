import { Details, Summary } from '../../components/ui';
import { money, number } from '../../lib/model';
import type { useNewOrder } from './useNewOrder';

export function OrderSummary({ order }: { order: ReturnType<typeof useNewOrder> }) {
  const { inbound, form, code, p, total, qty, price } = order;
  return (
    <Summary {...form} action={inbound ? 'Buat pesanan' : 'Alokasikan stok'} cancel={inbound ? 'po' : 'so'}>
      <Details
        items={[
          ['Nomor', code],
          ['SKU', p.sku],
          ['Jumlah', number(total) + ' ' + p.unit],
          ['Tersedia', p.available],
          ['Setelah pemesanan', inbound ? p.available : p.available - total],
          ['Nilai pesanan', money(+qty * +price)],
        ]}
      />
    </Summary>
  );
}
