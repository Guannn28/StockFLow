import { useState } from 'react';
import { useApp } from '../../app/state';
import { Button, Details, Head, Link, Select, Title } from '../../components/ui';
import { locations, capacity, sum, free } from '../../lib/model';

export function BinsPage() {
  const { w, warehouse, data, id, rows } = useApp();
  const [bin, set] = useState(locations.includes(id) ? id : id.length === 4 ? id + '-01' : 'A-01-03'),
    rack = bin.slice(0, 4);
  const lots = data.lots.filter((l) => l.warehouseId === w && l.quantity > 0);
  const here = lots.filter((l) => l.bin === bin);
  return (
    <>
      <Title name="Lokasi penyimpanan" hint={warehouse.name + ' / Zona ' + rack[0] + ' / Rak ' + rack}>
        {here.some((l) => free(l) > 0) && (
          <Button to={'transfer/' + bin} primary>
            Pindahkan stok
          </Button>
        )}
      </Title>
      <div className="split">
        <section className="panel">
          <Head title={'Rak ' + rack}>
            <div className="toolbar">
              <Select
                empty="Pilih rak"
                value={rack}
                onChange={(s) => s && set(s + '-01')}
                options={locations.filter((s) => s.endsWith('-01')).map((s) => s.slice(0, 4))}
              />
            </div>
          </Head>
          <div className="row">
            {['Terisi', 'Kosong', 'Penuh', 'Dipilih'].map((v, i) => (
              <span key={v} className={'chip ' + ['ok', '', 'warn', 'active'][i]}>
                {v}
              </span>
            ))}
          </div>
          <div className="map">
            {locations
              .filter((b) => b.startsWith(rack))
              .map((b) => {
                const n = sum(
                  lots.filter((l) => l.bin === b),
                  (l) => l.quantity,
                );
                return (
                  <button
                    key={b}
                    className={n === capacity ? 'warn' : n ? 'ok' : 'insetless bg-slate-50'}
                    aria-pressed={b === bin}
                    onClick={() => set(b)}
                  >
                    {b}
                    <span>{n ? Math.max(1, Math.round((n / capacity) * 100)) + '%' : 'Kosong'}</span>
                  </button>
                );
              })}
          </div>
        </section>
        <aside className="panel">
          <h2>Lokasi {bin}</h2>
          <Details items={[['Kapasitas', sum(here, (l) => l.quantity) + ' / ' + capacity + ' unit']]} />
          {here.map((l) => {
            const p = rows.find((p) => p.id === l.productId)!;
            return (
              <div className="stack" key={l.productId + l.batch}>
                <hr />
                <Link to={'detail/' + p.id}>{p.name}</Link>
                <Details
                  items={[
                    ['SKU', p.sku],
                    ['Batch', l.batch],
                    ['Fisik', l.quantity],
                    ['Dialokasikan', l.held],
                    ['Karantina', l.blocked],
                    ['Tersedia', free(l)],
                  ]}
                />
              </div>
            );
          })}
          {!here.length && <p>Lokasi ini masih kosong</p>}
        </aside>
      </div>
    </>
  );
}
