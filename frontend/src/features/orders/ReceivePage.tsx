import { Field } from '../../components/ui';
import { check } from '../../lib/demo';
import { useOrder, OrderStep } from './OrderStep';

export function ReceivePage() {
  const { o, choices, empty } = useOrder('receive');
  if (!o) return empty;

  return (
    <OrderStep
      key={o.code}
      o={o}
      choices={choices}
      title="Barang yang diterima"
      guide={'Cocokkan barang dengan pesanan. Stok belum tersedia pada tahap ini.'}
      scan={{ amount: o.quantity }}
      validate={(order, f) => {
        order.batch = f.batch.trim().toUpperCase();
        check(order.batch, 'Batch wajib diisi.');
      }}
    >
      <Field label="Nomor penerimaan" value={o.code.replace('PO', 'GR')} readOnly />
      <Field label="Surat jalan" name="slip" defaultValue={o.details.slip} />
      <Field label="Lokasi bongkar" name="dock" defaultValue={o.details.dock || 'Dok 02'} />
      <Field label="Batch" name="batch" defaultValue={o.batch} />
    </OrderStep>
  );
}
