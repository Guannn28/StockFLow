import { labels, useApp } from '../../app/state';
import { List, Status, Title } from '../../components/ui';
import { useMasterForm } from './MasterForm';
import { status } from './status';

export function PartnerList({
  resource,
  name,
  hint,
}: {
  resource: 'clients' | 'vendors';
  name: string;
  hint: string;
}) {
  const { data, manager } = useApp();
  const { addButton, change, dialog } = useMasterForm(resource, name, manager);
  return (
    <>
      <Title name={labels[resource]} hint={hint}>
        {addButton}
      </Title>
      <List
        title={'Daftar ' + name}
        items={data[resource]}
        filters={[['Semua kota', (x) => x.city]]}
        cols={[labels[resource], 'Kontak', 'Telepon', 'Kota', 'Status', '']}
        row={(x) => [x.name, x.contact, x.phone, x.city, <Status value={status(x)} />, change(x)]}
      />
      {dialog}
    </>
  );
}
