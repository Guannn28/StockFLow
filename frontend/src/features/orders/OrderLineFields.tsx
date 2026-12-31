import { Field, Select } from '../../components/ui';
import type { useNewOrder } from './useNewOrder';

export function OrderLineFields({ order }: { order: ReturnType<typeof useNewOrder> }) {
  const { inbound, rows, p, count, qty, price, set, changeQty, changePrice } = order;
  return (
    <>
      <Select
        wide
        label="Produk"
        value={p.id}
        options={rows.map((x) => [x.id, x.sku + ' · ' + x.name])}
        onChange={(v) => set(+v)}
      />
      <Field
        label={inbound ? 'Jumlah karton (' + count + ' ' + p.unit + ')' : 'Jumlah (' + p.unit + ')'}
        type="number"
        min={1}
        value={qty}
        onChange={(e) => changeQty(e.target.value)}
      />
      <Field
        label={'Harga per ' + (inbound ? 'karton' : 'unit') + ' (Rp)'}
        type="number"
        min={0}
        value={price}
        onChange={(e) => changePrice(e.target.value)}
      />
    </>
  );
}
