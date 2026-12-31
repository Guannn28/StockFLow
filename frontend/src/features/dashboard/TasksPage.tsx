import { useState } from 'react';
import { useApp } from '../../app/state';
import { Button, Head, Status, Title } from '../../components/ui';
import { date, day, stages } from '../../lib/model';

export function TasksPage() {
  const { data, w, warehouse } = useApp(),
    [query, set] = useState('');
  const orders = data.orders.filter(
    (o) => o.warehouseId === w && (!query || o.code.includes(query.toUpperCase())),
  );
  return (
    <>
      <Title name="Tugas gudang" hint={warehouse.name + ' · ' + date(day(), true)}>
        <Button to="mobile" icon="maximize" primary>
          Mode pemindai
        </Button>
      </Title>
      <input
        type="search"
        placeholder="Cari nomor pesanan"
        aria-label="Cari nomor pesanan"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      <div className="board">
        {['Belum dimulai', 'Dikerjakan', 'Selesai'].map((name, i) => {
          const items = orders.filter(
            (o) => (o.receiptId ? 2 : ['receive', 'pick'].includes(o.stage) ? 0 : 1) === i,
          );
          return (
            <section key={name} className="panel">
              <Head title={name}>
                <small>{items.length} tugas</small>
              </Head>
              {items.map((o) => (
                <a key={o.code} className="task" href={'#' + o.stage + '/' + (o.receiptId || o.code)}>
                  <Status value={stages[o.stage]} />
                  <strong>
                    {data.products.find((p) => p.id === o.productId)?.name} · {o.quantity}
                  </strong>
                  <small>
                    {o.code} · {o.bin}
                  </small>
                  <p>
                    {o.partner} · {date(o.date)}
                  </p>
                </a>
              ))}
              {!items.length && <p>Belum ada tugas</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}
