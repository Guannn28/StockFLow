import { Button } from '../components/ui';

export function MissingPage() {
  return (
    <div className="panel">
      <h1>Halaman tidak tersedia</h1>
      <Button to="dash">Kembali ke ringkasan</Button>
    </div>
  );
}
