import { useState } from 'react';
import { go } from '../../app/state';
import { useSubmit } from '../../components/ui';
import { check } from '../../lib/demo';
import { usePickingTask, type PickingTask } from './usePickingTask';
import { EmptyTasks, ScannerLayout } from './ScannerLayout';
import { ScanFields } from './ScanFields';
import { ScanLocationPage } from './ScanLocationPage';

export function ScanProductPage() {
  const task = usePickingTask();
  if (!task) return <EmptyTasks />;
  if (!task.verified) return <ScanLocationPage />;
  return <ProductScan task={task} />;
}

function ProductScan({ task }: { task: PickingTask }) {
  const { o, p, key, verified } = task;
  const [code, setCode] = useState('');
  const form = useSubmit((f) => {
    const value = code.trim().toUpperCase();
    check(verified === 'location' || verified === 'product', 'Pindai lokasi terlebih dahulu.');
    check(value === p.barcode || value === p.sku, 'Produk tidak sesuai. Pindai ulang ' + p.sku + '.');
    check(f.batch.trim().toUpperCase() === o.batch, 'Batch tidak sesuai. Cari batch ' + o.batch + '.');
    sessionStorage.setItem(key, 'product');
    go('qty/' + o.code);
  });
  return (
    <ScannerLayout title="Pindai produk" step={2} code={o.code} form={form} action="Konfirmasi produk">
      <ScanFields task={task} code={code} setCode={setCode} product />
    </ScannerLayout>
  );
}
