import { Button } from '../../components/ui';

export function NoProducts() {
  return (
    <section className="panel">
      Belum ada produk aktif<Button to="products">Buka katalog</Button>
    </section>
  );
}
