import { useApp } from '../../app/state';
import { Button, Field, Head, Select, Status, Summary, Title, useSubmit } from '../../components/ui';
import { active } from '../../lib/model';

export function SettingsPage() {
  const { user, local, prefs, setPrefs, data, leave, w, toast } = useApp();
  const form = useSubmit((v) => {
    setPrefs({ home: +v.home, expiry: +v.expiry || 30, stock: !!v.stock, notify: !!v.notify });
    toast('Preferensi disimpan di browser ini');
  });
  return (
    <>
      <Title name="Pengaturan" hint="Profil dan preferensi gudang">
        <Button onClick={leave}>{local ? 'Masuk ke server' : 'Keluar'}</Button>
      </Title>
      <form className="split" onSubmit={form.submit}>
        <div className="panel">
          <Head title="Profil dan preferensi">
            <Status value="Aktif" />
          </Head>
          <div className="fields">
            <Field label="Nama lengkap" value={user.name} readOnly />
            <Field label="Email" value={user.email} readOnly />
            <Select
              label="Gudang default"
              name="home"
              initial={prefs.home || w}
              options={data.warehouses.filter(active).map((x) => [x.id, x.name])}
            />
            <Field label="Zona waktu" readOnly value="Asia/Jakarta (WIB)" />
            {local && (
              <Field
                type="number"
                min={1}
                max={365}
                label="Peringatan kedaluwarsa (hari)"
                name="expiry"
                defaultValue={prefs.expiry}
              />
            )}
          </div>
          <label className="row">
            <input type="checkbox" name="stock" defaultChecked={prefs.stock} />
            Peringatan stok minimum
          </label>
          <label className="row">
            <input type="checkbox" name="notify" defaultChecked={prefs.notify} />
            Tampilkan jumlah notifikasi
          </label>
        </div>
        <Summary
          {...form}
          action="Simpan preferensi"
          cancel="dash"
          title={local ? 'Demo lokal' : 'Akun server'}
        >
          <p>
            {local
              ? 'Semua transaksi demo tersimpan di browser ini. Masuk ke server untuk mengelola data StockFlow.'
              : 'Preferensi berlaku untuk akun ini di browser yang sedang digunakan.'}
          </p>
        </Summary>
      </form>
    </>
  );
}
