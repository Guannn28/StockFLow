import { useApp } from '../../app/state';
import { Button, Title } from '../../components/ui';
import { OrderList } from './OrderList';

export function PurchaseOrdersPage() {
  const { warehouse } = useApp();
  return (
    <>
      <Title name="Barang masuk" hint={warehouse.name + ' · Dari pembelian sampai penempatan.'}>
        <Button primary icon="plus" to="newpo">
          Buat pesanan
        </Button>
      </Title>
      <OrderList incoming={true} />
    </>
  );
}
