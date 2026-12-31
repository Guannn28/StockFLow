import { go, useApp } from '../../app/state';
import { useSubmit } from '../../components/ui';
import { usePickingTask } from './usePickingTask';
import { EmptyTasks, ScannerLayout } from './ScannerLayout';
import { TaskDetails } from './ScanFields';

export function WrongLocationPage() {
  const { param } = useApp();
  const task = usePickingTask();
  const form = useSubmit(() => {
    if (task) go('scan/' + task.o.code);
  });
  if (!task) return <EmptyTasks />;
  const { o } = task;
  let scanned = param;
  try {
    scanned = decodeURIComponent(param);
  } catch {
    scanned = 'Kode tidak terbaca';
  }
  return (
    <ScannerLayout title="Lokasi tidak sesuai" step={1} code={o.code} form={form} action="Pindai ulang">
      <div className="camera">
        <h2>{scanned || '—'}</h2>
      </div>
      <TaskDetails task={task} />
      <div role="alert" className="feedback bad">
        <strong>Lokasi yang dipindai {scanned}</strong>
        <br />
        Pindah ke {o.bin} lalu pindai ulang.
      </div>
    </ScannerLayout>
  );
}
