import { useState } from 'react';
import { Field, Select } from '../../components/ui';
import { day, type Order } from '../../lib/model';
import { check } from '../../lib/demo';
import { useOrder, OrderStep } from './OrderStep';

export function QualityCheckPage() {
  const { o, choices, empty } = useOrder('qc');
  if (!o) return empty;
  return <Inspection key={o.code} o={o} choices={choices} />;
}

function Inspection({ o, choices }: { o: Order; choices: Order[] }) {
  const [pass, passQty] = useState(String(o.quantity)),
    [reject, rejectQty] = useState('0'),
    [blocked, blockQty] = useState('0');
  return (
    <OrderStep
      key={o.code}
      o={o}
      choices={choices}
      title="Hasil pemeriksaan"
      guide={'Pisahkan unit yang ditolak dan barang yang perlu dikarantina.'}
      validate={(_, f) => {
        check(
          +pass + +reject + +blocked === o.quantity,
          'Total lolos, ditolak, dan karantina harus sama dengan jumlah diterima.',
        );
        Object.assign(f, { pass, reject, blocked });
      }}
    >
      <Field label="Nomor batch" readOnly value={o.batch} />
      <Field type="date" label="Kedaluwarsa" min={day()} name="expiry" defaultValue={o.details.expiry} />
      <Select
        label="Kondisi kemasan"
        name="condition"
        options={['Utuh dan tersegel', 'Rusak', 'Segel bocor']}
      />
      <Select label="Kesesuaian label" name="label" options={['Sesuai', 'Tidak sesuai']} />
      <Field
        label="Lolos pemeriksaan"
        type="number"
        min={0}
        value={pass}
        onChange={(e) => passQty(e.target.value)}
      />
      <Field
        label="Ditolak"
        type="number"
        min={0}
        value={reject}
        onChange={(e) => rejectQty(e.target.value)}
      />
      <Field
        label="Karantina"
        type="number"
        min={0}
        value={blocked}
        onChange={(e) => blockQty(e.target.value)}
      />
    </OrderStep>
  );
}
