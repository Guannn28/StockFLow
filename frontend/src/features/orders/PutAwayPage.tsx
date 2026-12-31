import { Field } from '../../components/ui';
import { useOrder, OrderStep } from './OrderStep';

export function PutAwayPage() {
  const { o, choices, empty } = useOrder('put');
  if (!o) return empty;

  return (
    <OrderStep
      key={o.code}
      o={o}
      choices={choices}
      title="Rincian penempatan"
      guide={'Periksa tujuan sebelum menyimpan. Unit karantina masuk ke Q-01.'}
      scan={{ amount: o.details.pass, min: 0 }}
      changeQty={Number(o.details.pass) + Number(o.details.blocked)}
      availableDelta={+o.details.pass}
      validate={(order, f) => {
        order.bin = f.bin.trim().toUpperCase();
      }}
    >
      <Field label="Lokasi asal" readOnly value={'Area QC · ' + o.details.dock} />
      <Field label="Pindai lokasi tujuan" name="bin" placeholder="A-01-03" />
    </OrderStep>
  );
}
