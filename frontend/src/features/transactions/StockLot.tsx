import { useState } from 'react';
import { useApp } from '../../app/state';
import { Button, Details, Field, Select } from '../../components/ui';
import { free, number, signed, type Lot } from '../../lib/model';

export function useStockLot(defaultBin: string) {
  const { rows, id } = useApp();
  const places = rows.flatMap((p) => p.places).filter((l) => l.bin !== 'Q-01');
  const init = places.find((l) => l.bin === (id || defaultBin)) || places[0];
  const [pid, product] = useState(init?.productId),
    [pick, select] = useState(init);
  const [qty, setQty] = useState('');
  const p = rows.find((p) => p.id === pid),
    options = places.filter((l) => l.productId === pid);
  const l = options.includes(pick) ? pick : options[0];
  return { p, l, qty, setQty, places, options, pid, product, select };
}

type Selection = ReturnType<typeof useStockLot>;
export function EmptyStock() {
  return (
    <div className="panel">
      Belum ada stok di rak.<Button to="po">Buka barang masuk</Button>
    </div>
  );
}

export function LotFields({ selection }: { selection: Selection }) {
  const { rows, warehouse } = useApp();
  const { places, pid, product, setQty, options, select, l } = selection;
  const key = (x: Lot) => x.bin + ' / ' + x.batch;
  return (
    <>
      <Select
        wide
        label="Produk"
        options={rows
          .filter((p) => places.some((l) => l.productId === p.id))
          .map((p) => [p.id, p.sku + ' · ' + p.name])}
        value={pid}
        onChange={(v) => {
          product(+v);
          setQty('');
        }}
      />
      <Field label="Gudang asal" readOnly value={warehouse.name} />
      <Select
        label="Lokasi asal / batch"
        value={key(l)}
        options={options.map(key)}
        onChange={(v) => select(options.find((x) => key(x) === v)!)}
      />
    </>
  );
}

export function LotBalance({ selection, delta }: { selection: Selection; delta: number }) {
  const { p, l, qty } = selection;
  if (!p || !l) return null;
  return (
    <>
      <strong>
        {p.sku} · {l.bin}
      </strong>
      <Details
        items={[
          ['Saldo sistem', number(l.quantity) + ' ' + p.unit],
          ['Tersedia', number(free(l))],
          ['Perubahan', qty ? signed(delta) : '—'],
          ['Saldo akhir', qty ? number(l.quantity + delta) : '—'],
        ]}
      />
    </>
  );
}
