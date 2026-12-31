import { labels, useApp } from '../../app/state';
import { Field, Head, Select, Status, Title } from '../../components/ui';
import { active, day } from '../../lib/model';
import { useNewOrder } from './useNewOrder';
import { NoProducts } from './NoProducts';
import { OrderLineFields } from './OrderLineFields';
import { OrderSummary } from './OrderSummary';

export function NewSalesOrderPage() {
  const { rows } = useApp();
  if (!rows.length) return <NoProducts />;
  return <NewSalesOrderForm />;
}

function NewSalesOrderForm() {
  const order = useNewOrder(false);
  const { data, warehouse, code, form } = order;
  return (
    <>
      <Title name={labels.newso} hint={code + ' / ' + warehouse.name} />
      <form className="split" onSubmit={form.submit}>
        <section className="panel">
          <Head title="Informasi penjualan">
            <Status value="Draf" />
          </Head>
          <div className="fields">
            <Select
              label="Pelanggan"
              name="partner"
              options={data.clients.filter(active).map((x) => x.name)}
            />
            <Field label="Gudang asal" readOnly value={warehouse.name} />
            <Field type="date" label="Batas kirim" name="date" min={day()} defaultValue={day()} />
            <Field type="time" name="deadline" label="Jam kirim (WIB)" defaultValue="16:00" />
            <OrderLineFields order={order} />
            <Field label="Layanan kurir" name="courier" />
            <Field label="Alamat tujuan" name="address" />
          </div>
          <div className="feedback info">Alokasi memakai batch yang akan kedaluwarsa lebih dulu (FEFO).</div>
        </section>
        <OrderSummary order={order} />
      </form>
    </>
  );
}
