import {
  useEffect,
  useRef,
  useState,
  type ReactNode as Node,
  type FormEvent,
  type InputHTMLAttributes,
  type ButtonHTMLAttributes,
} from 'react';
import { current, group, labels, useApp } from '../app/state';
import { number } from '../lib/model';
export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.7}
      aria-hidden="true"
    >
      {name === 'menu' ? (
        <path d="M3 5h18M3 12h18M3 19h18" />
      ) : name === 'close' ? (
        <path d="M5 5l14 14M5 19 19 5" />
      ) : (
        <use href={'/icons.svg#' + name} />
      )}
    </svg>
  );
}
export function Button({
  children,
  to,
  primary,
  icon,
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { to?: string; primary?: boolean; icon?: string }) {
  const style = 'btn ' + (primary ? 'primary ' : '') + className,
    content = (
      <>
        {icon && <Icon name={icon} size={17} />}
        {children}
      </>
    );
  return to ? (
    <a className={style} href={'#' + to}>
      {content}
    </a>
  ) : (
    <button type={type} className={style} {...props}>
      {content}
    </button>
  );
}
export function Link({ to, children, arrow }: { to: string; children: Node; arrow?: boolean }) {
  return (
    <a href={'#' + to} className="link">
      {children}
      {arrow && <Icon name="chevron_right" size={15} />}
    </a>
  );
}
export function Title({
  name,
  hint,
  children,
  tabs = true,
}: {
  name: string;
  hint?: Node;
  children?: Node;
  tabs?: boolean;
}) {
  const { page, allowed } = useApp(),
    list = group(page).filter(allowed);
  const active = current(page);
  return (
    <>
      <section className="title between">
        <div>
          <h1>{name}</h1>
          {hint && <p>{hint}</p>}
        </div>
        {children && <div className="row">{children}</div>}
      </section>
      {tabs && list.length > 1 && (
        <nav aria-label="Bagian" className="tabs">
          <select aria-label="Pilih bagian" value={active} onChange={(e) => (location.hash = e.target.value)}>
            {list.map((k) => (
              <option key={k} value={k}>
                {labels[k]}
              </option>
            ))}
          </select>
          {list.map((k) => (
            <a key={k} href={'#' + k} aria-current={active === k ? 'page' : undefined}>
              {labels[k]}
            </a>
          ))}
        </nav>
      )}
    </>
  );
}
export function Head({ title, children }: { title: string; children?: Node }) {
  return (
    <div className="between">
      <h2>{title}</h2>
      {children}
    </div>
  );
}
export function Status({ value }: { value: string }) {
  const tone = /Menipis|Menunggu|Selisih|Hampir|Periksa|Tinggi|Segera|Tiba/.test(value)
    ? 'warn'
    : /Habis|Ditolak|Kedaluwarsa|Tidak aktif|Dibatalkan/.test(value)
      ? 'bad'
      : /Diperiksa|Siap|Pengiriman|Pemeriksaan|Pengemasan/.test(value)
        ? 'info'
        : /Pengambilan|Penempatan|Penerimaan/.test(value)
          ? 'active'
          : /Arsip|Draf|Baru/.test(value)
            ? ''
            : 'ok';
  return <span className={'chip ' + tone}>{value}</span>;
}
export function Details({ items }: { items: [string, Node][] }) {
  return (
    <dl>
      {items.map(([k, v], i) => (
        <div key={i}>
          <dt>{k}</dt>
          <dd>{v ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
export type Metric = [string, number | string, string?, string?];
export function Metrics({ items }: { items: Metric[] }) {
  return (
    <div className="metrics">
      {items.map(([label, n, unit, to]) => {
        const inner = (
          <>
            <strong>
              {typeof n === 'number' ? number(n) : n}
              {unit && <small>{unit}</small>}
            </strong>
            <span>{label}</span>
          </>
        );
        return to ? (
          <a key={label} className="box" href={'#' + to}>
            {inner}
          </a>
        ) : (
          <div key={label} className="box">
            {inner}
          </div>
        );
      })}
    </div>
  );
}
export function Field({
  label,
  wide,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; wide?: boolean }) {
  return (
    <label className={'field ' + (wide ? 'wide' : '')}>
      {label}
      <input required={!props.readOnly} {...props} />
    </label>
  );
}
type Option = string | number | readonly [string | number, string];
export function Select({
  label,
  options,
  value,
  onChange,
  empty,
  wide,
  name,
  initial,
  required = true,
}: {
  label?: string;
  options: Option[];
  value?: string | number;
  onChange?: (v: string) => void;
  empty?: string;
  wide?: boolean;
  name?: string;
  initial?: string | number;
  required?: boolean;
}) {
  const select = (
    <select
      aria-label={label || empty}
      name={name}
      required={required}
      value={value}
      defaultValue={initial}
      onChange={onChange ? (e) => onChange(e.target.value) : undefined}
    >
      {empty && <option value="">{empty}</option>}
      {options.map((x) => {
        const [v, l] = typeof x === 'object' ? x : [x, x];
        return (
          <option key={v} value={v}>
            {l}
          </option>
        );
      })}
    </select>
  );
  return label ? (
    <label className={'field ' + (wide ? 'wide' : '')}>
      {label}
      {select}
    </label>
  ) : (
    select
  );
}
export function Search({
  value,
  set,
  placeholder = 'Cari di daftar ini',
}: {
  value: string;
  set: (s: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="search">
      <Icon name="search" size={16} />
      <input
        aria-label={placeholder}
        type="search"
        value={value}
        onChange={(e) => set(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}
export function Failure({ message }: { message: string }) {
  return message ? (
    <div className="feedback bad" role="alert">
      {message}
    </div>
  ) : null;
}
export function useSubmit(fn: (form: Record<string, string>) => Promise<void> | void) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    lock = useRef(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await fn(form);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Gagal menyimpan data.');
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  return { submit, busy, error, setError };
}
export function Summary({
  title = 'Ringkasan',
  children,
  action,
  cancel,
  busy,
  error,
}: {
  title?: string;
  children: Node;
  action: string;
  cancel: string;
  busy: boolean;
  error: string;
}) {
  return (
    <section className="panel summary">
      <h2>{title}</h2>
      {children}
      <Failure message={error} />
      <Button type="submit" primary disabled={busy}>
        {busy ? 'Menyimpan…' : action}
      </Button>
      {!busy && <Button to={cancel}>Batal</Button>}
    </section>
  );
}
export function Dialog({ title, close, children }: { title: string; close: () => void; children: Node }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector<HTMLInputElement>('input:not([readonly])')?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="stack">
        <Head title={title}>
          <button type="button" className="square" aria-label="Tutup" onClick={close}>
            <Icon name="close" />
          </button>
        </Head>
        {children}
      </div>
    </dialog>
  );
}
export function Table({
  cols,
  rows,
  numeric = [],
  empty = 'Belum ada data',
  compact = false,
}: {
  cols: string[];
  rows: Node[][];
  numeric?: number[];
  empty?: Node;
  compact?: boolean;
}) {
  const [n, set] = useState(0),
    max = Math.max(Math.ceil(rows.length / 25) - 1, 0),
    page = Math.min(n, max),
    start = page * 25;
  useEffect(() => set(0), [rows.length]);
  return (
    <>
      {rows.length ? (
        <div className="tablewrap" tabIndex={0}>
          <table className={compact ? 'dense' : ''}>
            <thead>
              <tr>
                {cols.map((c, i) => (
                  <th key={c} className={numeric.includes(i) ? 'numeric' : ''}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(start, start + 25).map((r, i) => (
                <tr key={i}>
                  {r.map((v, j) => (
                    <td key={j} data-label={cols[j]} className={numeric.includes(j) ? 'numeric' : ''}>
                      {v ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty">{empty}</div>
      )}
      {!compact && rows.length > 0 && (
        <footer className="pager between">
          <span>
            {number(start + 1)}–{number(Math.min(rows.length, start + 25))} dari {number(rows.length)}
          </span>
          <div className="row">
            <button className="square" aria-label="Sebelumnya" disabled={!page} onClick={() => set(page - 1)}>
              <Icon name="arrow_left" size={16} />
            </button>
            {page + 1} / {max + 1}
            <button
              className="square"
              aria-label="Berikutnya"
              disabled={page === max}
              onClick={() => set(page + 1)}
            >
              <Icon name="chevron_right" size={16} />
            </button>
          </div>
        </footer>
      )}
    </>
  );
}
export function List<T>({
  title,
  items,
  cols,
  row,
  search,
  filters,
  numeric,
  empty,
  tools,
}: {
  title: string;
  items: T[];
  cols: string[];
  row: (t: T) => Node[];
  search?: (t: T) => string;
  filters?: [string, (t: T) => string][];
  numeric?: number[];
  empty?: Node;
  tools?: Node;
}) {
  const [q, set] = useState(''),
    [selected, choose] = useState<Record<string, string>>({});
  const filtered = items.filter(
    (t) =>
      (search ? search(t) : Object.values(t as object).join(' '))
        .toLowerCase()
        .includes(q.trim().toLowerCase()) &&
      filters?.every(([key, f]) => !selected[key] || selected[key] === f(t)) !== false,
  );
  return (
    <section className="panel">
      <Head title={title}>{tools}</Head>
      <div className="toolbar">
        <Search value={q} set={set} />
        {filters?.map(([k, f]) => (
          <Select
            key={k}
            empty={k}
            options={[...new Set(items.map(f))].filter(Boolean)}
            value={selected[k] || ''}
            onChange={(v) => choose({ ...selected, [k]: v })}
          />
        ))}
      </div>
      <Table
        cols={cols}
        numeric={numeric}
        rows={filtered.map(row)}
        empty={items.length ? 'Tidak ada hasil yang cocok' : empty}
      />
    </section>
  );
}
