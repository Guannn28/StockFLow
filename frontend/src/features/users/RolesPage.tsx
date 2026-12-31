import { useApp } from '../../app/state';
import { Button, Table, Title } from '../../components/ui';

export function RolesPage() {
  const { admin, local } = useApp();
  return (
    <>
      <Title name="Hak akses" hint="Izin per peran berlaku untuk semua gudang.">
        {admin && (
          <Button primary to="users">
            Kelola pengguna
          </Button>
        )}
      </Title>
      <section className="panel">
        <h2>Izin per modul</h2>
        <Table
          compact
          cols={['Modul', 'Admin gudang', 'Manajer', 'Staf gudang']}
          rows={[
            ['Data master', 'Kelola', 'Kelola', 'Lihat'],
            ['Gudang', 'Kelola', 'Lihat', 'Lihat'],
            ['Transaksi stok', 'Catat', 'Catat', 'Catat'],
            ['Opname dan koreksi', 'Catat', 'Catat', 'Tidak ada'],
            ['Pengguna dan peran', 'Kelola', 'Tidak ada', 'Tidak ada'],
            ['Log aktivitas', 'Lihat', 'Lihat', 'Tidak ada'],
            ...(local ? [['Persetujuan', 'Setujui', 'Setujui', 'Tidak ada']] : []),
          ]}
        />
        <p>Izin mengikuti peran akun. Admin dapat mengubah peran di daftar pengguna.</p>
      </section>
    </>
  );
}
