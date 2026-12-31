import { labels, useApp } from '../../app/state';
import { Link, List, Title } from '../../components/ui';
import { useMasterForm } from './MasterForm';

export function CategoriesPage() {
  const { data, manager, local, id } = useApp();
  const { addButton, change, dialog } = useMasterForm('categories', 'kategori', manager, id === 'new');
  return (
    <>
      <Title name={labels.cats} hint="Kelompok produk dan satuan dasar.">
        {addButton}
      </Title>
      <List
        title="Kategori produk"
        items={data.categories}
        cols={[
          'Nama kategori',
          'Satuan dasar',
          ...(local ? ['Konversi per karton'] : []),
          'Produk aktif',
          '',
        ]}
        row={(x) => {
          const p = data.products.filter((a) => a.categoryId === x.id && a.active);
          return [
            x.name,
            [...new Set(p.map((a) => a.unit))].join(', ') || '—',
            ...(local ? [[...new Set(p.map((a) => a.pack + ' ' + a.unit))].join(', ') || '—'] : []),
            p.length,
            change(x),
          ];
        }}
      />
      {dialog}
      {id === 'new' && !dialog && <Link to="edit">Kembali ke formulir produk</Link>}
    </>
  );
}
