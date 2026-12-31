import { useApp } from '../../app/state';
import { Button, Link, List, Metrics, Status, Title } from '../../components/ui';
import { sum, zones } from '../../lib/model';

export function ZonesPage() {
  const { w, warehouse, data } = useApp();
  const areas = zones(data, w),
    used = sum(areas, (a) => a.used);
  return (
    <>
      <Title name="Zona & rak" hint={warehouse.name + ' / Kapasitas per area penyimpanan'}>
        <Button primary to="bins">
          Lihat lokasi
        </Button>
      </Title>
      <Metrics
        items={[
          ['Zona', 3],
          ['Rak', 30],
          ['Lokasi penyimpanan', 1200],
          ['Terisi', Math.round(used / 12) + '%'],
        ]}
      />
      <List
        title="Pemakaian rak"
        items={areas}
        cols={['Zona', 'Rentang rak', 'Fungsi', 'Terisi', 'Kosong', 'Pemakaian', 'Status']}
        row={(a) => [
          <Link to={'bins/' + a.code + '-01'}>Zona {a.code}</Link>,
          a.code + '-01 – ' + a.code + '-10',
          a.name,
          a.used,
          400 - a.used,
          a.pct + '%',
          <Status value={a.pct >= 85 ? 'Hampir penuh' : 'Normal'} />,
        ]}
      />
    </>
  );
}
