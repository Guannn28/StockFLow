import { useState } from 'react';
import { useApp } from '../../app/state';
import { Field } from '../../components/ui';
import { check, findLot } from '../../lib/demo';
import { ReturnForm } from './ReturnForm';

export function CustomerReturnPage() {
  const { rows, w } = useApp();
  const [pid, set] = useState(0);
  const [batchCode, readBatch] = useState('');
  const p = rows.find((x) => x.id === pid) || rows[0];
  return (
    <ReturnForm
      incoming
      options={rows}
      p={p}
      select={set}
      resolveLot={(d, f) => {
        const batch = f.batch.trim().toUpperCase();
        check(batch, 'Masukkan kode batch.');
        const target = { productId: p.id, warehouseId: w, bin: 'Q-01', batch };
        check(
          !d.lots.some((l) => l.productId === p.id && l.batch === batch && l.expiry !== f.expiry),
          'Tanggal kedaluwarsa tidak cocok dengan batch.',
        );
        return findLot(d, target) || { ...target, expiry: f.expiry, held: 0, blocked: 0, quantity: 0 };
      }}
    >
      <Field
        label="Batch"
        name="batch"
        value={batchCode}
        onChange={(e) => readBatch(e.target.value.toUpperCase())}
      />
      <Field
        key={batchCode}
        label="Kedaluwarsa"
        type="date"
        name="expiry"
        defaultValue={p?.places.find((l) => l.batch === batchCode)?.expiry}
      />
    </ReturnForm>
  );
}
