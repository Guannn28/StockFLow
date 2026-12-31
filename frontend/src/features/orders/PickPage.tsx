import { Button, Field } from '../../components/ui';
import { check } from '../../lib/demo';
import { useOrder, OrderStep } from './OrderStep';

export function PickPage() {
  const { o, choices, empty } = useOrder('pick');
  if (!o) return empty;

  return (
    <OrderStep
      key={o.code}
      o={o}
      choices={choices}
      title="Daftar pengambilan"
      guide={'Ambil dari ' + o.bin + ' lalu serahkan ke meja kemas ' + o.details.desk + '.'}
      scan={{ amount: o.quantity }}
      action={
        <Button icon="maximize" to={'mobile/' + o.code}>
          Mode pemindai
        </Button>
      }
      validate={(_, f) => {
        check(
          f.bin.trim().toUpperCase() === o.bin && f.batch.trim().toUpperCase() === o.batch,
          'Lokasi atau batch tidak sesuai. Periksa label pengambilan.',
        );
      }}
    >
      <Field label={'Pindai lokasi · ' + o.bin} name="bin" />
      <Field label={'Cocokkan batch · ' + o.batch} name="batch" />
    </OrderStep>
  );
}
