import { useEffect, useState } from 'react';
import { go } from '../../app/state';
import { useSubmit } from '../../components/ui';
import { check } from '../../lib/demo';
import { usePickingTask, type PickingTask } from './usePickingTask';
import { EmptyTasks, ScannerLayout } from './ScannerLayout';
import { ScanFields } from './ScanFields';

export function ScanLocationPage() {
  const task = usePickingTask();
  return task ? <LocationForm task={task} /> : <EmptyTasks />;
}

function LocationForm({ task }: { task: PickingTask }) {
  const { o, key } = task;
  const [code, setCode] = useState('');
  useEffect(() => {
    sessionStorage.removeItem(key);
  }, [key]);
  const form = useSubmit(() => {
    const value = code.trim().toUpperCase();
    check(value, 'Masukkan lokasi yang terbaca.');
    sessionStorage.removeItem(key);
    if (value !== o.bin) {
      go('wrong/' + o.code + '/' + encodeURIComponent(value));
      return;
    }
    sessionStorage.setItem(key, 'location');
    go('barcode/' + o.code);
  });
  return (
    <ScannerLayout title="Pindai lokasi" step={1} code={o.code} form={form} action="Konfirmasi lokasi">
      <ScanFields task={task} code={code} setCode={setCode} />
    </ScannerLayout>
  );
}
