import type { ReactNode } from 'react';
import { go, useApp } from '../../app/state';
import { Button, Field, Head, Status, Summary, Title, useSubmit } from '../../components/ui';
import { day, free, log, ref } from '../../lib/model';
import { check, findLot } from '../../lib/demo';
import { useStockLot, EmptyStock, LotFields, LotBalance } from './StockLot';

type Selection = ReturnType<typeof useStockLot>;
export function AdjustmentForm({
  selection,
  count,
  delta,
  children,
}: {
  selection: Selection;
  count: boolean;
  delta: number;
  children: ReactNode;
}) {
  const { data, w, warehouse, user, save, toast } = useApp();
  const { p, l, pid, qty } = selection;
  const code = ref('ADJ', 4 + data.adjustments.length);
  const form = useSubmit((f) => {
    save((d) => {
      const src = findLot(d, l);
      check(src && src.quantity === l.quantity, 'Saldo berubah. Periksa kembali.');
      check(f.reason.trim(), 'Alasan wajib diisi.');
      if (count) check(+f.recount === +qty, 'Hasil hitung ulang harus sama dengan hitung pertama.');
      check(delta !== 0 || count, 'Jumlah koreksi tidak boleh nol.');
      check(free(src) + delta >= 0, 'Saldo setelah koreksi tidak cukup untuk alokasi yang ada.');
      check(
        !d.adjustments.some(
          (a) =>
            a.status === 'Menunggu' &&
            a.productId === pid &&
            a.warehouseId === w &&
            a.bin === src.bin &&
            a.batch === src.batch,
        ),
        'Masih ada pengajuan untuk batch dan lokasi ini. Periksa halaman persetujuan.',
      );
      const source = count ? ref('OP', d.adjustments.length + 2) : f.source;
      d.adjustments.unshift({
        code,
        source,
        productId: src.productId,
        warehouseId: w,
        bin: src.bin,
        batch: src.batch,
        expected: src.quantity,
        delta,
        reason: f.reason,
        actor: user.name,
        status: 'Menunggu',
        date: day(),
        note: f.notes,
      });
      log(d, user, 'Mengajukan koreksi', code, src.quantity, 'Menunggu', w);
    });
    toast('Pengajuan disimpan. Saldo menunggu persetujuan.');
    go('approval');
  });
  if (!p || !l) return <EmptyStock />;
  return (
    <>
      <Title name={count ? 'Stok opname' : 'Penyesuaian stok'} hint={warehouse.name + ' · ' + user.name}>
        <Button to="stock">Kembali</Button>
      </Title>
      <form className="split" onSubmit={form.submit}>
        <div className="panel">
          <Head title={count ? 'Hasil hitung fisik' : 'Rincian koreksi'}>
            <Status value="Draf" />
          </Head>
          <div className="fields">
            <LotFields selection={selection} />
            {children}
            <Field label="Alasan" name="reason" wide />
            <Field label="Catatan atau nama berkas bukti (opsional)" name="notes" required={false} wide />
          </div>
          <div className="inset">Saldo baru berlaku setelah pengawas menyetujui koreksi.</div>
        </div>
        <Summary {...form} action="Ajukan persetujuan" title={code} cancel="stock">
          <LotBalance selection={selection} delta={delta} />
        </Summary>
      </form>
    </>
  );
}
