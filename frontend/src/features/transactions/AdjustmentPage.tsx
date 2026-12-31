import { useState } from 'react';
import { useApp } from '../../app/state';
import { Field, Select } from '../../components/ui';
import { TransactionForm } from './TransactionForm';
import { useStockLot, EmptyStock } from './StockLot';
import { AdjustmentForm } from './AdjustmentForm';

export function AdjustmentPage() {
  const { local } = useApp();
  return local ? <ManualAdjustment /> : <TransactionForm type="ADJUSTMENT" />;
}

function ManualAdjustment() {
  const selection = useStockLot('A-02-01');
  const { p, l, qty, setQty } = selection;
  const [mode, sign] = useState('Pengurangan');
  if (!p || !l) return <EmptyStock />;
  const delta = mode === 'Pengurangan' ? -Number(qty) : Number(qty);
  return (
    <AdjustmentForm selection={selection} count={false} delta={delta}>
      <Select label="Jenis koreksi" options={['Pengurangan', 'Penambahan']} value={mode} onChange={sign} />
      <Field label="Referensi bukti" name="source" />
      <Field
        type="number"
        min={1}
        label={'Jumlah (' + p.unit + ')'}
        value={qty}
        onChange={(e) => setQty(e.target.value)}
      />
    </AdjustmentForm>
  );
}
