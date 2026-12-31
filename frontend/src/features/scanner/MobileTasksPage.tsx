import { go, useApp } from '../../app/state';
import { Button, Details, Select, Status } from '../../components/ui';
import { usePickingTask } from './usePickingTask';
import { EmptyTasks, ScannerLayout } from './ScannerLayout';

export function MobileTasksPage() {
  const { warehouse } = useApp();
  const task = usePickingTask();
  if (!task) return <EmptyTasks />;
  const { o, p, choices, key, quantity } = task;
  return (
    <ScannerLayout title="Tugas saya" hint={warehouse.name}>
      <Select
        label="Pesanan"
        options={choices.map((x) => [x.code, x.code + ' · ' + x.partner])}
        value={o.code}
        onChange={(v) => go('mobile/' + v)}
      />
      <section className="panel">
        <div className="between">
          <Status value="Pengambilan" />
          <small>{o.details.deadline?.replace(':', '.')} WIB</small>
        </div>
        <h2>
          Ambil {quantity} {p.name}
        </h2>
        <Details
          items={[
            ['Lokasi', o.bin],
            ['Produk', p.sku],
            ['Batch', o.batch],
          ]}
        />
      </section>
      <section className="panel">
        <h2>Berikutnya</h2>
        <p>Kemas pesanan · Meja {o.details.desk}</p>
        <p>Serahkan paket ke kurir</p>
      </section>
      <div className="controls">
        <Button
          primary
          onClick={() => {
            sessionStorage.removeItem(key);
            go('scan/' + o.code);
          }}
        >
          Mulai pengambilan
        </Button>
        <Button to="dash">Kembali ke ringkasan</Button>
      </div>
    </ScannerLayout>
  );
}
