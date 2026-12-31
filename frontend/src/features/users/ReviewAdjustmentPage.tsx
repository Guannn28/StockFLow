import { useState } from 'react';
import { go, useApp } from '../../app/state';
import { Button, Details, Failure, Field, Head, Select, Status, Title, useSubmit } from '../../components/ui';
import { signed } from '../../lib/model';
import { approve, check } from '../../lib/demo';
import { ApprovalsPage } from './ApprovalsPage';

export function ReviewAdjustmentPage() {
  const { data, warehouse, w, id, save, user, toast } = useApp();
  const list = data.adjustments.filter((x) => x.warehouseId === w);
  const pending = list.filter((x) => x.status === 'Menunggu'),
    a = id ? list.find((x) => x.code === id) : pending[0];
  const [reject, set] = useState(false);
  const form = useSubmit((f) => {
    check(a, 'Pilih dokumen.');
    if (reject) check(f.note.trim(), 'Tulis alasan penolakan.');
    let next = 'approval';
    save((d) => {
      const item = d.adjustments.find((x) => x.code === a.code)!;
      approve(d, user, item, f.note, reject);
      if (!reject) next = 'approved/' + item.receiptId;
    });
    if (reject) toast('Pengajuan ditolak');
    go(next);
  });
  if (!a) return <ApprovalsPage />;
  const p = data.products.find((x) => x.id === a.productId)!;
  return (
    <>
      <Title name="Tinjau penyesuaian" hint={a.code + ' · ' + warehouse.name}>
        <Button to="approval">Kembali</Button>
      </Title>
      <form className="split" onSubmit={form.submit}>
        <section className="panel">
          <Head title="Bukti dan alasan">
            <Status value={a.status} />
          </Head>
          <Details
            items={[
              ['Pengaju', a.actor],
              ['Referensi', a.source],
              ['Produk', p.sku + ' · ' + p.name],
              ['Lokasi', a.bin],
              ['Batch', a.batch],
              ['Alasan', a.reason],
              ['Catatan', a.note || '—'],
            ]}
          />
          {a.status === 'Menunggu' && (
            <>
              <Select
                label="Keputusan"
                value={reject ? 'Tolak' : 'Setujui'}
                onChange={(s) => set(s === 'Tolak')}
                options={['Setujui', 'Tolak']}
              />
              <Field label="Catatan pemeriksa" name="note" required={reject} />
            </>
          )}
        </section>
        <section className="panel summary">
          <h2>Dampak koreksi</h2>
          <Details
            items={[
              ['Saldo sebelumnya', a.expected],
              ['Selisih', signed(a.delta)],
              ['Saldo baru', a.expected + a.delta],
            ]}
          />
          <Failure message={form.error} />
          {a.status === 'Menunggu' && (
            <Button primary type="submit" disabled={form.busy}>
              {reject ? 'Tolak koreksi' : 'Setujui koreksi'}
            </Button>
          )}
          {a.receiptId && <Button to={'approved/' + a.receiptId}>Lihat bukti</Button>}
          <Button to="approval">Kembali ke daftar</Button>
        </section>
      </form>
    </>
  );
}
