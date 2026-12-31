import { Field } from '../../components/ui';
import { useOrder, OrderStep } from './OrderStep';

export function ShipPage() {
  const { o, choices, empty } = useOrder('ship');
  if (!o) return empty;

  return (
    <OrderStep
      key={o.code}
      o={o}
      choices={choices}
      title="Serah terima ke kurir"
      guide={'Konfirmasi hanya setelah paket diserahkan ke kurir.'}
      changeQty={-o.quantity}
    >
      <Field label="Nomor paket" readOnly value={o.code.replace('SO', 'PK')} />
      <Field label="Kurir" name="courier" defaultValue={o.details.courier} />
      <Field label="Nomor resi" name="tracking" />
      <Field label="Nomor manifest" name="manifest" />
      <Field label="Lokasi muat" name="dock" defaultValue="Dok 04" />
      <Field label="Penerima dari kurir" name="recipient" />
    </OrderStep>
  );
}
