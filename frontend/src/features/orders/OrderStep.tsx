import type { ReactNode } from 'react';
import { go, labels, useApp } from '../../app/state';
import { Button, Details, Field, Head, Select, Status, Summary, Title, useSubmit } from '../../components/ui';
import { date, log, number, stages, type Order, type Stage } from '../../lib/model';
import { check, completeOrder } from '../../lib/demo';
import { flow } from './flow';
import { NoProducts } from './NoProducts';

export function useOrder(stage: Stage) {
  const { data, w, id, rows } = useApp();
  const choices = data.orders.filter((o) => o.warehouseId === w && o.stage === stage);
  const o = rows.length ? (id ? choices.find((x) => x.code === id) : choices[0]) : undefined;
  const empty = !rows.length ? (
    <NoProducts />
  ) : (
    <>
      <Title name={labels[stage]} hint="Tidak ada pesanan pada tahap ini." />
      <div className="panel">
        <Button to={flow[0].includes(stage) ? 'po' : 'so'}>Daftar pesanan</Button>
      </div>
    </>
  );
  return { o, choices, empty };
}

type StepProps = {
  o: Order;
  choices: Order[];
  title: string;
  guide: string;
  children: ReactNode;
  action?: ReactNode;
  scan?: { amount: number | string; min?: number };
  changeQty?: number;
  availableDelta?: number;
  validate?: (order: Order, fields: Record<string, string>) => void;
};

export function OrderStep({
  o,
  choices,
  title,
  guide,
  children,
  action,
  scan,
  changeQty = 0,
  availableDelta = 0,
  validate,
}: StepProps) {
  const { warehouse, rows, user, save, w } = useApp();
  const p = rows.find((x) => x.id === o.productId)!,
    { code, inbound, quantity: q } = o;
  const step = flow[inbound ? 0 : 1],
    index = step.indexOf(o.stage),
    next = step[index + 1];
  const form = useSubmit((f) => {
    let route = next + '/' + code;
    save((d) => {
      const order = d.orders.find((x) => x.code === code && x.stage === o.stage);
      check(order, 'Pesanan sudah diproses.');
      if (scan) {
        check(
          [p.barcode, p.sku].includes(f.scan.trim().toUpperCase()),
          'Produk tidak sesuai. Pindai ulang kode batang atau SKU.',
        );
        check(+f.amount === +scan.amount, 'Jumlah tidak sesuai dengan dokumen.');
      }
      validate?.(order, f);
      Object.assign(order.details, f);
      if (index === 2) route = next + '/' + completeOrder(d, user, order);
      else {
        order.stage = next;
        log(d, user, stages[o.stage], code, stages[o.stage], stages[next], w);
      }
    });
    go(route);
  });
  return (
    <>
      <Title
        name={stages[o.stage] + (scan ? ' barang' : '')}
        hint={code + ' / ' + o.partner + ' · Langkah ' + (index + 1) + ' dari 3'}
      >
        {action}
        <Button to={inbound ? 'po' : 'so'}>Kembali</Button>
      </Title>
      <form className="split" onSubmit={form.submit}>
        <section className="panel">
          <Head title={title}>
            <Status value={stages[o.stage]} />
          </Head>
          <div className="fields">
            <Select
              label="Nomor pesanan"
              value={code}
              onChange={(v) => go(o.stage + '/' + v)}
              options={choices.map((x) => [x.code, x.code + ' · ' + x.partner])}
            />
            <Field label="Petugas" value={user.name} readOnly />
            <Field label="Produk" wide readOnly value={p.sku + ' · ' + p.name} />
            {children}
            {scan && (
              <>
                <Field label="SKU atau kode batang" name="scan" autoComplete="off" />
                <Field
                  label={'Jumlah (' + p.unit + ')'}
                  type="number"
                  name="amount"
                  min={scan.min ?? 1}
                  defaultValue={scan.amount}
                />
              </>
            )}
          </div>
          <p className="inset">{guide}</p>
        </section>
        <Summary
          {...form}
          cancel={inbound ? 'po' : 'so'}
          action={
            index === 2
              ? inbound
                ? 'Konfirmasi penempatan'
                : 'Konfirmasi pengiriman'
              : 'Lanjut ke ' + stages[next].toLowerCase()
          }
        >
          <Details
            items={[
              ['Gudang', warehouse.name],
              ['Pesanan', o.code],
              ['Produk', p.sku],
              ['Batch', o.batch || '—'],
              ['Jumlah', number(q) + ' ' + p.unit],
              ['Mitra', o.partner],
              ['Tanggal', date(o.date)],
            ]}
          />
          {!inbound && <p>{o.details.address}</p>}
          <hr />
          <Details
            items={[
              ['Stok fisik', number(p.physical)],
              ['Perubahan', changeQty],
              ['Setelah konfirmasi', number(p.physical + changeQty)],
              ['Tersedia', p.available + availableDelta],
            ]}
          />
        </Summary>
      </form>
    </>
  );
}
