import { Button, Field, Failure, useSubmit } from '../../components/ui';
import { api } from '../../lib/api';
export function LoginPage({ enter, expired }: { enter: (demo: boolean) => void; expired: boolean }) {
  const { submit, busy, error } = useSubmit(async (form) => {
    const { token } = await api<{ token: string }>('auth/login', form);
    sessionStorage.setItem('sf.session', token);
    enter(false);
  });
  return (
    <div className="login">
      <form className="panel" onSubmit={submit}>
        <div className="brand">
          <img src="/mark.svg" width="40" alt="" />
          StockFlow
        </div>
        <div>
          <h1>Masuk ke gudang</h1>
          <p>Gunakan akun StockFlow dari admin gudang.</p>
        </div>
        <Field name="email" label="Email" type="email" autoComplete="username" />
        <Field
          label="Kata sandi"
          name="password"
          type="password"
          maxLength={128}
          autoComplete="current-password"
        />
        <Failure message={error || (expired ? 'Sesi berakhir. Silakan masuk kembali.' : '')} />
        <Button primary type="submit" disabled={busy}>
          {busy ? 'Memeriksa akun…' : 'Masuk'}
        </Button>
        <hr />
        <Button onClick={() => enter(true)}>Buka demo lokal</Button>
        <small>Data demo hanya tersimpan di browser ini dan terpisah dari data server.</small>
      </form>
    </div>
  );
}
