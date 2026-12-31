import { useState } from 'react';
import { csv, useApp } from '../../app/state';
import { Button, Link, Metrics, Search, Select, Table, Title, Failure } from '../../components/ui';
import { date, day, clock, doc, number, signed, sum, types, type Receipt } from '../../lib/model';
import { useQuery } from '../../lib/query';

export function LedgerPage() {
  const { data, w, id, param, local, warehouse } = useApp();
  const [pid, product] = useState(Number(id) || 0),
    [q, search] = useState(''),
    [kind, type] = useState(''),
    [actor, person] = useState('');
  const initial = id === 'today' ? day() : id === 'day' ? param : '';
  const [from, start] = useState(initial),
    [to, end] = useState(initial);
  const p = data.products.find((x) => x.id === pid);
  const params = new URLSearchParams({ warehouseId: String(w) });
  for (const [key, value] of Object.entries({
    q: q.trim().replace(/^#/, ''),
    sku: p?.sku,
    type: kind,
    from,
    to,
  }))
    if (value) params.set(key, value);
  const result = useQuery<Receipt[]>(local ? '' : 'history?' + params, true);
  const history = (local ? data.receipts : result.value || []).filter(
    (r) =>
      (!pid || pid === r.productId) &&
      (!kind || kind === r.type) &&
      (!from || day(r.createdAt) >= from) &&
      (!to || day(r.createdAt) <= to) &&
      (!local || [doc(r), r.reference].join(' ').toLowerCase().includes(q.trim().toLowerCase())) &&
      r.movements.some((m) => m.warehouseId === w),
  );
  const rows = history
    .filter((r) => !actor || actor === r.actor)
    .flatMap((r) => r.movements.filter((m) => m.warehouseId === w).map((m) => ({ r, m })));
  const incoming = sum(rows, (x) => Math.max(x.m.delta, 0)),
    outgoing = sum(rows, (x) => Math.max(-x.m.delta, 0));
  const cols = [
    'Tanggal',
    'Referensi',
    'Aktivitas',
    'Produk',
    'Lokasi',
    'Masuk',
    'Keluar',
    local ? 'Saldo batch di lokasi' : 'Saldo',
    'Petugas',
  ];
  const values = rows.map(({ r, m }) => [
    date(r.createdAt) + ' ' + clock(r.createdAt),
    doc(r),
    types[r.type],
    data.products.find((x) => x.id === r.productId)?.sku || '',
    m.bin ? m.bin + (r.batch ? ' · ' + r.batch : '') : warehouse.name,
    Math.max(m.delta, 0),
    Math.min(m.delta, 0),
    m.balanceAfter,
    r.actor,
  ]);
  return (
    <>
      <Title name="Kartu stok" hint={(p ? p.sku + ' / ' + p.name + ' · ' : '') + warehouse.name}>
        {p && <Button to={'detail/' + pid}>Detail produk</Button>}
        <Button
          primary
          icon="download"
          disabled={!rows.length}
          onClick={() => csv('mutasi', [cols, ...values])}
        >
          Ekspor CSV
        </Button>
      </Title>
      <Metrics
        items={[
          ['Bukti transaksi', new Set(rows.map((x) => x.r.id)).size],
          ['Mutasi masuk', signed(incoming)],
          ['Mutasi keluar', signed(-outgoing)],
          ['Perubahan bersih', signed(incoming - outgoing)],
        ]}
      />
      <section className="panel">
        <h2>Riwayat mutasi</h2>
        <div className="toolbar">
          <Search value={q} set={search} placeholder="Nomor bukti atau referensi" />
          <Select
            empty="Semua produk"
            value={pid || ''}
            options={data.products.map((x) => [x.id, x.sku + ' · ' + x.name])}
            onChange={(s) => product(+s)}
          />
          <Select empty="Semua mutasi" value={kind} options={Object.entries(types)} onChange={type} />
          <Select
            empty="Semua petugas"
            options={[...new Set(history.map((r) => r.actor).concat(actor ? [actor] : []))]}
            value={actor}
            onChange={person}
          />
        </div>
        <div className="toolbar">
          Dari
          <input
            type="date"
            aria-label="Dari tanggal"
            value={from}
            max={to}
            onChange={(e) => start(e.target.value)}
          />
          sampai
          <input
            aria-label="Sampai tanggal"
            type="date"
            min={from}
            value={to}
            onChange={(e) => end(e.target.value)}
          />
          <button
            className="link"
            onClick={() => {
              start('');
              end('');
              product(0);
              type('');
              person('');
              search('');
            }}
          >
            Hapus filter
          </button>
        </div>
        {result.error ? (
          <>
            <Failure message={result.error} />
            <Button onClick={result.retry}>Coba lagi</Button>
          </>
        ) : !local && !result.value ? (
          <p role="status">Memuat riwayat…</p>
        ) : (
          <Table
            cols={cols}
            numeric={[5, 6, 7]}
            rows={rows.map(({ r, m }, i) => [
              values[i][0],
              <Link to={'receipt/' + r.id}>{doc(r)}</Link>,
              types[r.type],
              values[i][3],
              values[i][4],
              m.delta > 0 ? <span className="positive">{signed(m.delta)}</span> : '—',
              m.delta < 0 ? <span className="negative">{signed(m.delta)}</span> : '—',
              number(m.balanceAfter),
              r.actor,
            ])}
            empty="Tidak ada mutasi yang cocok"
          />
        )}
      </section>
    </>
  );
}
