import { useApp } from '../../app/state';
import { number } from '../../lib/model';

export function usePickingTask(done = false) {
  const { data, w, id } = useApp();
  const choices = data.orders.filter((x) => x.stage === 'pick' && x.warehouseId === w);
  const o = done
    ? data.orders.find(
        (x) => x.code === id && x.warehouseId === w && ['pack', 'ship', 'sent'].includes(x.stage),
      )
    : id
      ? choices.find((x) => x.code === id)
      : choices[0];
  const p = data.products.find((x) => x.id === o?.productId);
  const key = 'sf.scan.' + w + '.' + o?.code;
  const verified = sessionStorage.getItem(key);
  if (!o || !p) return null;
  const quantity = number(o.quantity) + ' ' + p.unit;
  return { o, p, choices, key, verified, quantity };
}

export type PickingTask = NonNullable<ReturnType<typeof usePickingTask>>;
