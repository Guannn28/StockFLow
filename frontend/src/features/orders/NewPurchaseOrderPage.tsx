import { labels, useApp } from '../../app/state';
import { Field, Head, Select, Status, Title } from '../../components/ui';
import { active, date, day } from '../../lib/model';
import { useNewOrder } from './useNewOrder';
import { NoProducts } from './NoProducts';
import { OrderLineFields } from './OrderLineFields';
import { OrderSummary } from './OrderSummary';

export function NewPurchaseOrderPage() {
  const { rows } = useApp();
  if (!rows.length) return <NoProducts />;
  return <NewPurchaseOrderForm />;
}

function NewPurchaseOrderForm() {
  const order = useNewOrder(true);
  const { data, warehouse, code, form } = order;
  return (
    <>
      <Title name={labels.newpo} hint={code + ' / ' + warehouse.name} />
      <form className="split" onSubmit={form.submit}>
        <section className="panel">
          <Head title="Informasi pembelian">
            <Status value="Draf" />
          </Head>
          <div className="fields">
            <Select label="Pemasok" name="partner" options={data.vendors.filter(active).map((x) => x.name)} />
            <Field label="Gudang tujuan" readOnly value={warehouse.name} />
            <Field type="date" label="Estimasi tiba" name="date" min={day()} defaultValue={day()} />
            <Field label="Tanggal pemesanan" readOnly value={date(day())} />
            <OrderLineFields order={order} />
          </div>
          <div className="feedback info">Stok bertambah setelah pemeriksaan dan penempatan.</div>
        </section>
        <OrderSummary order={order} />
      </form>
    </>
  );
}
