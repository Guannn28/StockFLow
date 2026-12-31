import { useState, type ReactNode } from 'react';
import { go, labels, useApp } from '../../app/state';
import { Button, Details, Field, Select, Summary, Title, useSubmit } from '../../components/ui';
import { active, doc, ref, type Data, type Lot, type Stock } from '../../lib/model';
import { change, check, record } from '../../lib/demo';

export function ReturnForm({
  incoming,
  options,
  p,
  select,
  children,
  resolveLot,
  limit,
}: {
  incoming: boolean;
  options: Stock[];
  p: Stock | undefined;
  select: (id: number) => void;
  children: ReactNode;
  resolveLot: (data: Data, fields: Record<string, string>) => Lot;
  limit?: number;
}) {
  const { data, warehouse, user, save } = useApp();
  const [q, qty] = useState('');
  const delta = incoming ? +q : -Number(q);
  const form = useSubmit((f) => {
    let receipt = 0;
    save((d) => {
      check(p, 'Pilih produk.');
      const l = resolveLot(d, f);
      if (!incoming) check(l.blocked >= +q, 'Jumlah melebihi stok karantina.');
      receipt = record(
        d,
        user,
        incoming ? 'RECEIPT' : 'ISSUE',
        l,
        [change(d, l, delta, delta)],
        ref('RT', 1 + d.receipts.filter((r) => doc(r).startsWith('RT-')).length),
        f.reference + ' · ' + f.reason,
        { party: f.party, notes: incoming ? 'Karantina · Q-01' : 'Retur pemasok' },
      );
    });
    go('receipt/' + receipt);
  });
  if (!p)
    return (
      <>
        <Title name={labels[incoming ? 'retin' : 'retout']} hint="Belum ada stok untuk diretur." />
        <Button to="returns">Semua retur</Button>
      </>
    );
  return (
    <>
      <Title name={incoming ? 'Retur dari pelanggan' : 'Retur ke pemasok'} hint={warehouse.name} />
      <form className="split" onSubmit={form.submit}>
        <section className="panel">
          <h2>{incoming ? 'Barang dikembalikan' : 'Pengiriman ke pemasok'}</h2>
          <div className="fields">
            <Field label={incoming ? 'Nomor pengiriman' : 'Referensi penerimaan'} name="reference" />
            <Select
              label={incoming ? 'Pelanggan' : 'Pemasok'}
              name="party"
              options={(incoming ? data.clients : data.vendors).filter(active).map((x) => x.name)}
            />
            <Select
              wide
              label="Produk"
              value={p.id}
              onChange={(v) => select(+v)}
              options={options.map((x) => [x.id, x.sku + ' · ' + x.name])}
            />
            {children}
            <Field
              label={'Jumlah (' + p.unit + ')'}
              type="number"
              min={1}
              max={limit}
              value={q}
              onChange={(e) => qty(e.target.value)}
            />
            <Field wide label="Alasan" name="reason" />
          </div>
          <p className="inset">
            {incoming
              ? 'Barang dipisahkan ke karantina Q-01.'
              : 'Konfirmasi setelah barang diserahkan ke pemasok.'}
          </p>
        </section>
        <Summary {...form} action={incoming ? 'Masukkan karantina' : 'Konfirmasi retur'} cancel="returns">
          <Details
            items={[
              ['Stok fisik', p.physical],
              ['Perubahan', delta],
              ['Saldo akhir', p.physical + delta],
              ['Karantina akhir', p.blocked + delta],
              ['Tersedia', p.available],
            ]}
          />
        </Summary>
      </form>
    </>
  );
}
