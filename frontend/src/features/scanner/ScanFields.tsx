import { useState } from 'react';
import { Details, Field } from '../../components/ui';
import { type PickingTask } from './usePickingTask';
import { Camera } from './Camera';

export function TaskDetails({ task }: { task: PickingTask }) {
  const { o, p } = task;
  return (
    <section className="panel">
      <Details
        items={[
          ['Lokasi tujuan', o.bin],
          ['Produk', p.sku],
          ['Batch', o.batch],
        ]}
      />
    </section>
  );
}

export function ScanFields({
  task,
  code,
  setCode,
  product = false,
}: {
  task: PickingTask;
  code: string;
  setCode: (value: string) => void;
  product?: boolean;
}) {
  const { quantity, p } = task;
  const [read, setRead] = useState('');
  return (
    <>
      <Camera
        receive={(v) => {
          setCode(v);
          setRead('Kode terbaca · ' + v);
        }}
      />
      <TaskDetails task={task} />
      <p role="status">{read || 'Ambil ' + quantity + ' ' + p.name}</p>
      <Field
        label={product ? 'SKU atau kode batang' : 'Kode lokasi'}
        value={code}
        autoComplete="off"
        maxLength={80}
        onChange={(e) => setCode(e.target.value)}
      />
      {product && <Field label="Kode batch" name="batch" autoComplete="off" />}
    </>
  );
}
