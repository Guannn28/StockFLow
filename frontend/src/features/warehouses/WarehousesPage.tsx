import { useApp } from '../../app/state';
import { Button, List, Metrics, Status, Title } from '../../components/ui';
import { active, number, zones } from '../../lib/model';
import { useMasterForm } from '../catalog/MasterForm';
import { status } from '../catalog/status';

export function WarehousesPage() {
  const { data, admin, local, switchWarehouse } = useApp();
  const { addButton, change, dialog } = useMasterForm('warehouses', 'gudang', admin);
  const options = data.warehouses.map((x) => ({
    ...x,
    used: zones(data, x.id).reduce((n, z) => n + z.used, 0),
  }));
  const activeWh = options.filter(active),
    used = activeWh.reduce((n, z) => n + z.used, 0);
  return (
    <>
      <Title name="Gudang" hint="Kapasitas dan aktivitas di seluruh gudang.">
        {local && <Button to="zones">Lihat zona</Button>}
        {addButton}
      </Title>
      {local && (
        <Metrics
          items={[
            ['Gudang aktif', activeWh.length, 'gudang'],
            ['Total lokasi', activeWh.length * 1200],
            ['Terisi', used],
            ['Kosong', activeWh.length * 1200 - used],
          ]}
        />
      )}
      <List
        title="Daftar gudang"
        items={options}
        filters={[['Semua status', status]]}
        cols={[
          'Kode',
          'Nama gudang',
          ...(local ? ['Lokasi terisi', 'Kapasitas terpakai'] : []),
          'Status',
          '',
        ]}
        row={(x) => [
          x.code,
          x.active ? (
            <button className="link" onClick={() => switchWarehouse(x.id, local ? 'zones' : 'stock')}>
              {x.name}
            </button>
          ) : (
            x.name
          ),
          ...(local ? [number(x.used) + ' / 1.200', Math.round(x.used / 12) + '%'] : []),
          <Status value={status(x)} />,
          change(x),
        ]}
      />
      {dialog}
    </>
  );
}
