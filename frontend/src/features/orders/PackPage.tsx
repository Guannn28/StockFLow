import { Field } from '../../components/ui';
import { useOrder, OrderStep } from './OrderStep';

export function PackPage() {
  const { o, choices, empty } = useOrder('pack');
  if (!o) return empty;

  return (
    <OrderStep
      key={o.code}
      o={o}
      choices={choices}
      title="Isi dan ukuran paket"
      guide={'Periksa produk, jumlah, dan segel sebelum mengirim.'}
    >
      <Field label="Nomor paket" value={o.code.replace('SO', 'PK')} readOnly />
      <Field label="Meja kemas" name="desk" defaultValue={o.details.desk} />
      <Field label="Kemasan" name="package" defaultValue="Karton sedang" />
      <Field label="Dimensi (cm)" name="dimensions" placeholder="40 × 30 × 24" />
      <Field label="Berat kotor (kg)" name="weight" type="number" step=".01" min=".01" />
      <Field label="Segel" name="seal" />
    </OrderStep>
  );
}
