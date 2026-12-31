import type { ReactNode } from 'react';
import { useApp } from '../../app/state';
import { Button, Failure, useSubmit } from '../../components/ui';
import { accountName } from '../../lib/model';

function Header() {
  const { local, user } = useApp();
  return (
    <div className="between">
      <a className="row" href="#dash">
        <img src="/mark.svg" width="30" alt="" />
        <strong>StockFlow / Operator</strong>
      </a>
      <div className="row">
        {local && <small>Demo lokal</small>}
        <span className="avatar">{accountName(user.name)}</span>
      </div>
    </div>
  );
}

export function EmptyTasks() {
  return (
    <section className="scanner">
      <Header />
      <h1>Tugas saya</h1>
      <p>Tidak ada tugas pengambilan yang tersedia.</p>
      <Button to="mobile">Lihat tugas aktif</Button>
      <Button to="dash">Kembali ke ringkasan</Button>
    </section>
  );
}

type Props = {
  title: string;
  children: ReactNode;
} & (
  | { hint: string; step?: never }
  | { step: 1 | 2 | 3; code: string; form: ReturnType<typeof useSubmit>; action: string }
);
export function ScannerLayout(props: Props) {
  const { title, children, step } = props;
  return (
    <form className="scanner" onSubmit={step ? props.form.submit : (e) => e.preventDefault()}>
      <Header />
      <div>
        <small>{step ? 'Langkah ' + step + ' dari 3 · ' + props.code : props.hint}</small>
        <h1>{title}</h1>
      </div>
      {step && (
        <div className="track">
          <div style={{ width: step === 1 ? '33%' : step === 2 ? '66%' : '100%' }} />
        </div>
      )}
      {children}
      {step && (
        <>
          <Failure message={props.form.error} />
          <div className="controls">
            <Button type="submit" primary disabled={props.form.busy}>
              {props.action}
            </Button>
            <Button to={(step === 3 ? 'scan/' : 'mobile/') + props.code}>
              {step === 3 ? 'Pindai ulang' : 'Kembali ke tugas'}
            </Button>
          </div>
        </>
      )}
    </form>
  );
}
