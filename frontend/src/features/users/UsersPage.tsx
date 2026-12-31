import { useApp } from '../../app/state';
import { Button, List, Status, Title } from '../../components/ui';
import { roles } from '../../lib/model';
import { useMasterForm } from '../catalog/MasterForm';

export function UsersPage() {
  const { data, admin } = useApp();
  const { addButton, change, dialog } = useMasterForm('users', 'pengguna', admin);
  return (
    <>
      <Title name="Administrasi" hint="Kelola akun dan peran pengguna.">
        <Button to="roles">Hak akses</Button>
        {addButton}
      </Title>
      <List
        title="Pengguna"
        items={data.users}
        filters={[['Semua peran', (x) => roles[x.role]]]}
        cols={['Nama dan email', 'Peran', 'Gudang', 'Status', '']}
        row={(x) => [
          <>
            <strong>{x.name}</strong>
            <small>{x.email}</small>
          </>,
          roles[x.role],
          'Semua gudang',
          <Status value={x.active ? 'Aktif' : 'Tidak aktif'} />,
          change(x),
        ]}
      />
      {dialog}
    </>
  );
}
