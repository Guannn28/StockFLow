import { useApp } from '../../app/state';
import { Field } from '../../components/ui';
import { TransactionForm } from './TransactionForm';
import { useStockLot, EmptyStock } from './StockLot';
import { AdjustmentForm } from './AdjustmentForm';

export function StockCountPage() {
  const { local } = useApp();
  return local ? <PhysicalCount /> : <TransactionForm type="COUNT" />;
}

function PhysicalCount() {
  const selection = useStockLot('A-02-01');
  const { p, l, qty, setQty } = selection;
  if (!p || !l) return <EmptyStock />;
  return (
    <AdjustmentForm selection={selection} count delta={Number(qty) - l.quantity}>
      <Field
        type="number"
        min={0}
        label={'Hitung pertama (' + p.unit + ')'}
        value={qty}
        onChange={(e) => setQty(e.target.value)}
      />
      <Field type="number" label={'Hitung ulang (' + p.unit + ')'} name="recount" min={0} />
    </AdjustmentForm>
  );
}
