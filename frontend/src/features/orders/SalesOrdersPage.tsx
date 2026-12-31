import { useApp } from '../../app/state';
import { Button, Title } from '../../components/ui';
import { OrderList } from './OrderList';

export function SalesOrdersPage() {
  const { warehouse } = useApp();
  return (
    <>
      <Title name="Barang keluar" hint={warehouse.name + ' · Dari alokasi stok hingga serah terima.'}>
        <Button primary icon="plus" to="newso">
          Buat pesanan
        </Button>
      </Title>
      <OrderList incoming={false} />
    </>
  );
}
