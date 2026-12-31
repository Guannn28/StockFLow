import { useState } from 'react';
import { go, useApp } from '../../app/state';
import { Details, Field, useSubmit } from '../../components/ui';
import { log } from '../../lib/model';
import { check } from '../../lib/demo';
import { usePickingTask, type PickingTask } from './usePickingTask';
import { EmptyTasks, ScannerLayout } from './ScannerLayout';
import { ScanLocationPage } from './ScanLocationPage';

export function ConfirmQuantityPage() {
  const task = usePickingTask();
  if (!task) return <EmptyTasks />;
  if (task.verified !== 'product') return <ScanLocationPage />;
  return <QuantityForm task={task} />;
}

function QuantityForm({ task }: { task: PickingTask }) {
  const { o, p, key, verified, quantity } = task;
  const { w, user, save } = useApp();
  const [qty, setQty] = useState('');
  const form = useSubmit(() => {
    check(verified === 'product' && +qty === o.quantity, 'Jumlah harus sesuai pesanan.');
    save((d) => {
      const row = d.orders.find((x) => x.code === o.code && x.stage === 'pick');
      check(row, 'Pesanan sudah diproses.');
      row.stage = 'pack';
      row.details.picker = user.name;
      log(d, user, 'Pengambilan selesai', o.code, o.bin, 'Meja kemas ' + o.details.desk, w);
    });
    sessionStorage.removeItem(key);
    go('done/' + o.code);
  });
  return (
    <ScannerLayout
      title="Konfirmasi jumlah"
      step={3}
      code={o.code}
      form={form}
      action="Selesaikan pengambilan"
    >
      <div className="feedback ok" role="status">
        Produk dan batch sesuai
      </div>
      <section className="panel">
        <h2>{p.name}</h2>
        <p>
          {p.sku} · {o.batch} · {o.bin}
        </p>
        <Details items={[['Dipesan', quantity]]} />
        <Field
          type="number"
          inputMode="numeric"
          min={1}
          max={o.quantity}
          label="Jumlah diambil"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
        />
        <Details items={[['Sisa pengambilan', o.quantity - Number(qty) + ' ' + p.unit]]} />
      </section>
      <p className="inset">Letakkan barang di meja kemas {o.details.desk}.</p>
    </ScannerLayout>
  );
}
