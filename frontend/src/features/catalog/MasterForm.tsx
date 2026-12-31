import { useState } from 'react';
import { useApp } from '../../app/state';
import { Button, Dialog, Failure, Field, Select, useSubmit } from '../../components/ui';
import {
  log,
  nextId,
  roles,
  type Role,
  type User,
  type Category,
  type Warehouse,
  type Partner,
} from '../../lib/model';
import { check } from '../../lib/demo';
import { api } from '../../lib/api';

type Item = User | Category | Partner | Warehouse;
type Resource = 'categories' | 'warehouses' | 'users' | 'clients' | 'vendors';
export function useMasterForm(resource: Resource, name: string, canEdit: boolean, open = false) {
  const [editing, edit] = useState<Item | null | undefined>(open && canEdit ? null : undefined);
  const change = (x: Item) =>
    canEdit ? (
      <button className="link" onClick={() => edit(x)}>
        Ubah
      </button>
    ) : null;
  const addButton = canEdit ? (
    <Button primary icon="plus" onClick={() => edit(null)}>
      Tambah {name}
    </Button>
  ) : null;
  const dialog =
    editing !== undefined ? (
      <MasterForm item={editing} resource={resource} name={name} close={() => edit(undefined)} />
    ) : null;
  return { change, addButton, dialog };
}

function MasterForm({
  item,
  resource,
  name,
  close,
}: {
  item: Item | null;
  resource: Resource;
  name: string;
  close: () => void;
}) {
  const { user, local, refresh, save, toast } = useApp();
  const account = resource === 'users',
    partner = ['clients', 'vendors'].includes(resource),
    wh = resource === 'warehouses';
  const title = (item ? 'Ubah ' : 'Tambah ') + name;
  const { submit, error, busy } = useSubmit(async (f) => {
    const body: Record<string, unknown> = { name: f.name.trim() };
    check(body.name, 'Nama wajib diisi.');
    if (wh) body.code = f.code.trim().toUpperCase();
    if (item && resource !== 'categories') body.active = f.active === 'true';
    if (account) {
      body.role = f.role;
      if (!item) {
        body.email = f.email.trim().toLowerCase();
        if (!local) body.password = f.password;
      }
    }
    if (partner) Object.assign(body, { phone: f.phone, contact: f.contact, city: f.city });
    if (local)
      save((d) => {
        const list: Item[] = d[resource],
          row = list.find((x) => x.id === item?.id);
        if (wh) {
          check(
            body.active !== false || !d.orders.some((o) => o.warehouseId === item?.id && !o.receiptId),
            'Selesaikan pesanan gudang sebelum mengarsipkan.',
          );
          check(
            !d.warehouses.some((x) => x.id !== item?.id && x.code === body.code),
            'Kode gudang sudah terpakai.',
          );
          check(
            body.active !== false || !d.lots.some((x) => x.warehouseId === item?.id && x.quantity),
            'Saldo gudang harus nol sebelum diarsipkan.',
          );
        }
        if (account) {
          check(
            item?.id !== user.id || (body.role === 'ADMIN' && body.active),
            'Admin demo harus tetap aktif.',
          );
          check(!d.users.some((x) => x.email === body.email), 'Email sudah digunakan.');
        } else
          check(
            !list.some((x) => x.id !== item?.id && x.name.toLowerCase() === f.name.trim().toLowerCase()),
            'Nama sudah digunakan.',
          );
        const before = row?.name || '—';
        if (row) Object.assign(row, body);
        else list.push({ id: nextId(list), active: true, ...body } as Item);
        log(d, user, title, f.name, before, body);
      });
    else {
      await api(resource + (item ? '/' + item.id : ''), body, item ? 'PATCH' : 'POST');
      await refresh();
    }
    toast('Data ' + name + ' disimpan');
    close();
  });
  return (
    <Dialog title={title} close={close}>
      <form className="stack" onSubmit={submit}>
        {wh && (
          <Field label="Kode gudang" name="code" maxLength={100} defaultValue={(item as Warehouse)?.code} />
        )}
        <Field label={'Nama ' + name} name="name" defaultValue={item?.name} maxLength={200} />
        {account && (
          <>
            <Field
              type="email"
              label="Email"
              name="email"
              defaultValue={(item as User)?.email}
              readOnly={!!item}
            />
            {!item && !local && (
              <Field
                label="Kata sandi (minimal 12 karakter)"
                type="password"
                minLength={12}
                maxLength={128}
                name="password"
                autoComplete="new-password"
              />
            )}
            <Select
              label="Peran"
              name="role"
              initial={(item as User)?.role || ('STAFF' as Role)}
              options={Object.entries(roles)}
            />
            {local && (
              <small>Akun simulasi hanya untuk daftar pengguna demo. Akun login dibuat melalui server.</small>
            )}
          </>
        )}
        {partner &&
          (['contact', 'phone', 'city'] as const).map((k, i) => (
            <Field
              key={k}
              label={['Kontak', 'Telepon', 'Kota'][i]}
              name={k}
              defaultValue={(item as Partner)?.[k]}
            />
          ))}
        {item && 'active' in item && resource !== 'categories' && (
          <Select
            label="Status"
            name="active"
            initial={String(item.active)}
            options={[
              ['true', 'Aktif'],
              ['false', account ? 'Tidak aktif' : 'Arsip'],
            ]}
          />
        )}
        <Failure message={error} />
        <Button type="submit" primary disabled={busy}>
          Simpan {name}
        </Button>
      </form>
    </Dialog>
  );
}
