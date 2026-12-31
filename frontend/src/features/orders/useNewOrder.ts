import { useState } from 'react';
import { go, useApp } from '../../app/state';
import { useSubmit } from '../../components/ui';
import { day, log, ref, type Order } from '../../lib/model';
import { check, reserve } from '../../lib/demo';

export function useNewOrder(inbound: boolean) {
  const { data, rows, w, warehouse, id, user, save } = useApp();
  const [pid, set] = useState(Number(id) || rows[0].id),
    [qty, changeQty] = useState(''),
    [price, changePrice] = useState('');
  const p = rows.find((x) => x.id === pid) || rows[0];
  const count = inbound ? p.pack || 1 : 1,
    total = +qty * count;
  const key = inbound ? 'PO' : 'SO',
    code = ref(
      key,
      Math.max(
        0,
        ...data.orders.filter((x) => x.inbound === inbound).map((x) => Number(x.code.split('-').at(-1))),
      ) + 1,
    );
  const form = useSubmit((f) => {
    const order: Order = {
      inbound,
      code,
      warehouseId: w,
      productId: p.id,
      stage: inbound ? 'receive' : 'pick',
      quantity: total,
      batch: '',
      bin: '',
      date: f.date,
      partner: f.partner,
      details: { ...f, price, created: day(), desk: '02' },
    };
    check(Number.isSafeInteger(total) && total > 0, 'Periksa jumlah pesanan.');
    save((d) => {
      check(!d.orders.some((x) => x.code === code), 'Nomor pesanan sudah digunakan.');
      if (!inbound) reserve(d, order);
      d.orders.unshift(order);
      log(
        d,
        user,
        inbound ? 'Membuat pembelian' : 'Mengalokasikan stok',
        code,
        inbound ? '—' : p.available,
        inbound ? total : p.available - total,
        w,
      );
    });
    go(order.stage + '/' + code);
  });
  return {
    inbound,
    data,
    warehouse,
    rows,
    p,
    code,
    form,
    count,
    total,
    qty,
    price,
    set,
    changeQty,
    changePrice,
  };
}
