import { useState } from 'react';
import { csv, useApp } from '../../app/state';
import { Button, Failure, List, Title } from '../../components/ui';
import { date, clock, day, type Audit } from '../../lib/model';
import { useQuery } from '../../lib/query';

function format(value: unknown): string {
  if (value == null) return '—';
  if (typeof value === 'object')
    return Object.entries(value)
      .map(([k, v]) => k + ' ' + String(v))
      .join(' · ');
  return String(value);
}

export function AuditPage() {
  const { local, data, w, warehouse } = useApp();
  const [from, start] = useState(''),
    [to, end] = useState('');
  const remote = useQuery<Audit[]>(
    !local ? 'audit?' + new URLSearchParams({ ...(from && { from }), ...(to && { to }) }) : '',
    true,
  );
  const items = (local ? data.audit : remote.value || []).filter(
    (x) =>
      ((!x.warehouseId && !x.stockWarehouseId) || x.warehouseId === w || x.stockWarehouseId === w) &&
      (!from || day(x.createdAt) >= from) &&
      (!to || day(x.createdAt) <= to),
  );
  const cols = ['Waktu', 'Pengguna', 'Aktivitas', 'Referensi', 'Sebelum', 'Sesudah'];
  const row = (x: Audit) => [
    date(x.createdAt) + ' ' + clock(x.createdAt),
    x.actor,
    x.action,
    x.reference ||
      (x.stockProductId
        ? 'Minimum #'
        : x.productId
          ? 'Produk #'
          : x.userId
            ? 'Akun #'
            : x.categoryId
              ? 'Kategori #'
              : 'Gudang #') + (x.stockProductId || x.productId || x.userId || x.categoryId || x.warehouseId),
    format(x.before),
    format(x.after),
  ];
  return (
    <>
      <Title name="Log aktivitas" hint={'Perubahan di ' + warehouse.name + ' dan data master bersama'}>
        <Button
          icon="download"
          primary
          disabled={!items.length}
          onClick={() => csv('audit', [cols, ...items.map(row)])}
        >
          Ekspor CSV
        </Button>
      </Title>
      <div className="toolbar">
        Dari
        <input type="date" aria-label="Mulai" max={to} value={from} onChange={(e) => start(e.target.value)} />
        sampai
        <input type="date" aria-label="Akhir" min={from} value={to} onChange={(e) => end(e.target.value)} />
      </div>
      {remote.error ? (
        <>
          <Failure message={remote.error} />
          <Button onClick={remote.retry}>Coba lagi</Button>
        </>
      ) : !local && !remote.value ? (
        <p role="status">Memuat log…</p>
      ) : (
        <List
          title="Riwayat pengguna"
          cols={cols}
          items={items}
          row={row}
          filters={[['Semua pengguna', (x) => x.actor]]}
          search={(x) => row(x).join(' ')}
        />
      )}
    </>
  );
}
