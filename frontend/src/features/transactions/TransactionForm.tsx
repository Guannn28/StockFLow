import { useState } from 'react';
import { go, useApp } from '../../app/state';
import { Button, Details, Failure, Field, Head, Select, Title, useSubmit } from '../../components/ui';
import { api, ApiError } from '../../lib/api';
import { useQuery } from '../../lib/query';
import { check } from '../../lib/demo';
import { active, types, number, signed, type Kind, type Receipt, type Tx } from '../../lib/model';

type RequestBody = Omit<Tx, 'id'> & { requestId: string };
export function TransactionForm({ type }: { type: Kind }) {
  const { data, id, param, w, user } = useApp();
  const { value, error, retry } = useQuery<Receipt>(param ? 'transactions/' + param : '');
  const pending = JSON.parse(sessionStorage.getItem('sf.pending.' + user.id) || 'null') as RequestBody | null;
  if (param && !value && !pending)
    return (
      <section className="panel">
        {error || 'Memuat bukti asal…'}
        {error && <Button onClick={retry}>Coba lagi</Button>}
        <Button to="ledger">Riwayat</Button>
      </section>
    );
  if (!data.products.some(active) || !w)
    return (
      <section className="panel">
        <h2>Produk dan gudang aktif diperlukan</h2>
        <Button to={w ? 'products' : 'wh'}>{w ? 'Buka katalog' : 'Daftar gudang'}</Button>
      </section>
    );
  return (
    <Entry
      type={pending?.type || type}
      original={value}
      initial={pending?.productId || +id}
      pending={pending}
    />
  );
}

function Entry({
  type,
  original,
  initial,
  pending,
}: {
  type: Kind;
  original?: Receipt;
  initial: number;
  pending: RequestBody | null;
}) {
  const { data, w, user, refresh } = useApp();
  const reverse = type === 'TRANSFER',
    count = type === 'COUNT',
    adjust = type === 'ADJUSTMENT';
  const products = data.products.filter(active),
    warehouses = data.warehouses.filter(active);
  const [pid, choose] = useState(initial || products[0].id),
    [src, source] = useState(
      pending?.warehouseId || (reverse ? original?.destinationId : original?.warehouseId) || w,
    );
  const [dst, target] = useState(
    pending?.destinationId || original?.warehouseId || warehouses.find((x) => x.id !== src)?.id || 0,
  );
  const [q, quantity] = useState(pending ? String(pending.quantity) : ''),
    [query, set] = useState('');
  const [frozen, freeze] = useState(pending),
    [changed, change] = useState<number>(),
    [lookup, checking] = useState(false);
  const row = products.find((p) => p.id === pid),
    balance = (id: number) =>
      data.stocks.find((x) => x.productId === pid && x.warehouseId === id)?.quantity || 0;
  const before = frozen?.expectedQuantity ?? changed ?? balance(src),
    delta = count ? +q - before : type === 'RECEIPT' || adjust ? +q : -Number(q);
  const key = 'sf.pending.' + user.id;
  async function done(receipt: Receipt) {
    sessionStorage.removeItem(key);
    await refresh();
    go('receipt/' + receipt.id);
  }
  const form = useSubmit(async (f) => {
    check(row, 'Pilih produk aktif.');
    check(
      frozen || (q !== '' && Number.isInteger(+q) && before + delta >= 0 && (!adjust || delta !== 0)),
      'Periksa jumlah dan saldo yang tersedia.',
    );
    const body: RequestBody = frozen || {
      requestId: crypto.randomUUID(),
      type,
      productId: pid,
      warehouseId: src,
      quantity: +q,
      reference: f.reference.trim(),
      ...(reverse ? { destinationId: dst } : {}),
      ...(count ? { expectedQuantity: before } : {}),
      ...(f.original ? { originalId: +f.original } : {}),
      ...(f.notes?.trim() ? { notes: f.notes.trim() } : {}),
    };
    check(!reverse || (dst && dst !== src), 'Pilih gudang tujuan yang berbeda.');
    check(body.reference, 'Referensi atau alasan wajib diisi.');
    sessionStorage.setItem(key, JSON.stringify(body));
    try {
      await done(await api<Receipt>('transactions', body));
    } catch (e) {
      if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 401) {
        sessionStorage.removeItem(key);
        freeze(null);
        if (e.currentQuantity != null) {
          change(e.currentQuantity);
          await refresh();
          throw Error(e.message + ' Periksa saldo terbaru dan konfirmasi kembali.');
        }
      } else freeze(body);
      throw e;
    }
  });
  const name = (id: number) => warehouses.find((x) => x.id === id)?.name;
  const amount = (n: number) => number(n) + ' ' + (row?.unit || '');
  const filtered = products.filter((x) => (x.name + ' ' + x.sku).toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <Title name={types[type]} hint={name(src) + ' · ' + user.name}>
        <Button to="ledger">Riwayat</Button>
      </Title>
      <form className="split" onSubmit={form.submit}>
        <section className="panel">
          <Head title="Rincian transaksi" />
          <fieldset className="fields" disabled={!!frozen || form.busy}>
            {!original && !frozen && (
              <Field
                label="Cari produk atau SKU"
                type="search"
                wide
                required={false}
                value={query}
                onChange={(e) => {
                  const v = e.target.value;
                  set(v);
                  choose(
                    products.find((x) => (x.name + ' ' + x.sku).toLowerCase().includes(v.toLowerCase()))
                      ?.id || 0,
                  );
                  change(undefined);
                }}
              />
            )}
            <Select
              label="Produk"
              wide
              value={pid}
              empty="Pilih produk"
              options={filtered
                .filter((x) => !original || x.id === original.productId)
                .map((p) => [p.id, p.sku + ' · ' + p.name])}
              onChange={(v) => {
                choose(+v);
                change(undefined);
              }}
            />
            <Select
              label={reverse ? 'Gudang asal' : 'Gudang'}
              value={src}
              options={warehouses.filter((x) => !original || x.id === src).map((x) => [x.id, x.name])}
              onChange={(v) => {
                source(+v);
                change(undefined);
                if (dst === +v) target(warehouses.find((x) => x.id !== +v)?.id || 0);
              }}
            />
            {reverse && (
              <Select
                label="Gudang tujuan"
                value={dst}
                empty="Pilih tujuan"
                options={warehouses
                  .filter((x) => x.id !== src && (!original || x.id === dst))
                  .map((x) => [x.id, x.name])}
                onChange={(v) => target(+v)}
              />
            )}
            <Field
              label={
                (count ? 'Hasil hitung fisik' : adjust ? 'Selisih (+/−)' : 'Jumlah') +
                ' (' +
                (row?.unit || 'unit') +
                ')'
              }
              type="number"
              min={count ? 0 : adjust ? -2147483647 : 1}
              max={2147483647}
              step={1}
              value={q}
              onChange={(e) => quantity(e.target.value)}
            />
            {(adjust || original || frozen?.originalId) && (
              <Field
                label="Nomor bukti asal"
                name="original"
                min={1}
                type="number"
                readOnly={!!original}
                defaultValue={pending?.originalId || original?.id}
              />
            )}
            <Field
              label="Referensi atau alasan"
              wide
              name="reference"
              maxLength={500}
              defaultValue={pending?.reference}
            />
            <label className="wide">
              Catatan (opsional)
              <textarea name="notes" maxLength={2000} defaultValue={pending?.notes} />
            </label>
          </fieldset>
        </section>
        <section className="panel summary">
          <h2>Dampak transaksi</h2>
          <p>
            {row?.sku} · {row?.name}
          </p>
          <strong>{name(src)}</strong>
          <Details
            items={[
              ['Saldo saat ini', amount(before)],
              ['Perubahan', q ? signed(delta) : '—'],
              ['Saldo setelah transaksi', q ? amount(before + delta) : '—'],
            ]}
          />
          {reverse && dst > 0 && (
            <>
              <hr />
              <strong>{name(dst)}</strong>
              <Details
                items={[
                  ['Saldo saat ini', amount(balance(dst))],
                  ['Saldo setelah transfer', amount(balance(dst) + Number(q))],
                ]}
              />
            </>
          )}
          {reverse && warehouses.length < 2 && (
            <p className="feedback warn">Transfer memerlukan dua gudang aktif.</p>
          )}
          {before + delta < 0 && <Failure message="Saldo tidak mencukupi." />}
          <Failure message={form.error} />
          {frozen && (
            <>
              <p className="feedback warn">
                Hasil pengiriman belum pasti. Periksa status atau kirim ulang permintaan yang sama.
              </p>
              <Button
                disabled={form.busy || lookup}
                onClick={async () => {
                  checking(true);
                  try {
                    await done(await api<Receipt>('transactions/requests/' + frozen.requestId));
                  } catch (e) {
                    form.setError((e as Error).message);
                  } finally {
                    checking(false);
                  }
                }}
              >
                Periksa status
              </Button>
            </>
          )}
          <Button
            primary
            type="submit"
            disabled={form.busy || lookup || (!frozen && (!row || before + delta < 0 || (reverse && !dst)))}
          >
            {form.busy ? 'Menyimpan…' : frozen ? 'Kirim ulang' : 'Konfirmasi ' + types[type].toLowerCase()}
          </Button>
          {!frozen && <Button to="stock">Batal</Button>}
        </section>
      </form>
    </>
  );
}
