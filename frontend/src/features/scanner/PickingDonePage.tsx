import { useApp } from '../../app/state';
import { Button, Details, Head, Icon } from '../../components/ui';
import { usePickingTask } from './usePickingTask';
import { EmptyTasks, ScannerLayout } from './ScannerLayout';

export function PickingDonePage() {
  const { user } = useApp();
  const task = usePickingTask(true);
  if (!task) return <EmptyTasks />;
  const { o, p, quantity } = task;
  return (
    <ScannerLayout title="Tugas selesai" hint={o.code + ' / ' + o.partner}>
      <section className="panel">
        <Head title={quantity + ' diambil'}>
          <Icon name="check_circle" size={24} />
        </Head>
        <p>{p.name}</p>
        <Details
          items={[
            ['Lokasi asal', o.bin],
            ['Tujuan', 'Meja kemas ' + o.details.desk],
            ['Petugas', o.details.picker || user.name],
            ['Batch', o.batch],
          ]}
        />
      </section>
      <div className="controls">
        <Button primary to="mobile">
          Kembali ke tugas
        </Button>
        <Button to={o.stage + '/' + (o.receiptId || o.code)}>Lihat pesanan</Button>
      </div>
    </ScannerLayout>
  );
}
