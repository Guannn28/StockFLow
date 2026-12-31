import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, Search, Dialog, Link } from '../components/ui';
import { go, group, useApp } from './state';
import { accountName, active, doc, roles } from '../lib/model';
import { api } from '../lib/api';
import type { Receipt } from '../lib/model';

function Navigation({ close }: { close?: () => void }) {
  const { page, local, allowed, unread } = useApp();
  const sections: [string, string[][]][] = [
    [
      'Utama',
      [
        ['dash', 'grid', 'Ringkasan'],
        ['products', 'database', 'Data master'],
        ['wh', 'layers', 'Gudang'],
      ],
    ],
    [
      'Operasional',
      [
        ['stock', 'package', 'Persediaan'],
        [local ? 'po' : 'incoming', 'arrow_down_left', 'Barang masuk'],
        [local ? 'so' : 'outgoing', 'arrow_up_right', 'Barang keluar'],
        ['returns', 'rotate_ccw', 'Retur'],
        ['tasks', 'clipboard', 'Tugas'],
      ],
    ],
    [
      'Pemantauan',
      [
        ['report', 'chart_bar', 'Laporan'],
        ['notif', 'bell', 'Notifikasi'],
      ],
    ],
    [
      'Sistem',
      [
        [allowed('users') ? 'users' : 'roles', 'shield', 'Administrasi'],
        ['settings', 'settings', 'Pengaturan'],
      ],
    ],
  ];
  return (
    <>
      <a href="#dash" className="brand">
        <img width="39" height="39" src="/mark.svg" alt="" />
        <div>
          StockFlow<small>Inventory &amp; Warehouse</small>
        </div>
      </a>
      <nav aria-label="Menu utama" onClick={close}>
        {sections.map(([name, items]) => (
          <div key={name}>
            <div className="navlabel">{name}</div>
            {items
              .filter(([k]) => allowed(k))
              .map(([k, icon, title]) => (
                <a
                  key={k}
                  className="navlink"
                  href={'#' + k}
                  aria-current={page === k || group(page).includes(k) ? 'page' : undefined}
                >
                  <Icon name={icon} />
                  {title}
                  {k === 'notif' && unread > 0 && <span>{unread}</span>}
                </a>
              ))}
          </div>
        ))}
      </nav>
      {local && (
        <a href="#mobile" className="navfoot">
          <Icon name="maximize" size={20} />
          <div>
            Mode pemindai<small>Tugas operator</small>
          </div>
          <Icon name="chevron_right" size={15} />
        </a>
      )}
    </>
  );
}
function Finder({ close }: { close: () => void }) {
  const { data, local, w } = useApp(),
    [q, set] = useState(''),
    [remote, results] = useState<Receipt[]>([]),
    [error, fail] = useState('');
  const query = q.trim().toLowerCase();
  useEffect(() => {
    if (local || !query) return;
    let live = true;
    const t = setTimeout(() => {
      api<{ items: Receipt[] }>(
        'history?warehouseId=' + w + '&q=' + encodeURIComponent(query.replace(/^#/, '')),
      )
        .then((r) => {
          if (live) results(r.items);
        })
        .catch((e) => {
          if (live) fail(e.message);
        });
    }, 240);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [query]);
  const match = (s: string) => s.toLowerCase().includes(query);
  const links = [
    ...data.products
      .filter((x) => match(x.sku + ' ' + x.name + ' ' + (x.barcode || '')))
      .slice(0, 6)
      .map((x) => ['detail/' + x.id, x.sku + ' · ' + x.name]),
    ...data.orders
      .filter((x) => x.warehouseId === w && match(x.code + ' ' + x.partner))
      .slice(0, 4)
      .map((x) => [x.stage + '/' + (x.receiptId || x.code), x.code + ' · ' + x.partner]),
    ...(local
      ? data.receipts.filter(
          (r) => (r.warehouseId === w || r.destinationId === w) && match(doc(r) + ' ' + r.reference),
        )
      : remote
    )
      .slice(0, 5)
      .map((r) => ['receipt/' + r.id, doc(r) + ' · ' + r.reference]),
  ];
  return (
    <Dialog title="Cari produk atau dokumen" close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (links.length) {
            go(links[0][0]);
            close();
          }
        }}
      >
        <Search
          value={q}
          set={(v) => {
            set(v);
            results([]);
            fail('');
          }}
          placeholder="Produk, SKU, atau dokumen"
        />
        <div className="results" onClick={close}>
          {links.map(([key, name]) => (
            <Link key={key} to={key}>
              {name}
            </Link>
          ))}
          {!links.length && <p>{error || 'Tidak ada hasil yang cocok'}</p>}
        </div>
      </form>
    </Dialog>
  );
}
export function Shell({ children }: { children: ReactNode }) {
  const { w, data, user, page, id, local, unread, switchWarehouse, leave } = useApp();
  const [drawer, open] = useState(false),
    [search, find] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    open(false);
    find(false);
    if (menu.current) menu.current.open = false;
  }, [page, id]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menu.current) menu.current.open = false;
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        find(true);
      }
    };
    const away = (e: MouseEvent) => {
      if (menu.current && !menu.current.contains(e.target as HTMLElement)) menu.current.open = false;
    };
    document.addEventListener('keydown', key);
    document.addEventListener('click', away);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('click', away);
    };
  }, []);
  return (
    <div className="shell">
      <aside className="sidebar">
        <Navigation />
      </aside>
      {drawer && (
        <Dialog title="Menu" close={() => open(false)}>
          <Navigation close={() => open(false)} />
        </Dialog>
      )}
      <main className="work">
        <header className="topbar">
          <button className="square burger" aria-label="Buka menu" onClick={() => open(true)}>
            <Icon name="menu" />
          </button>
          <label className="picker">
            <small className="mobile-mode">{local ? 'Demo lokal' : 'Gudang aktif'}</small>
            <Icon name="map_pin" />
            <select aria-label="Gudang aktif" value={w} onChange={(e) => switchWarehouse(+e.target.value)}>
              {!w && <option value="0">Belum ada gudang</option>}
              {data.warehouses.filter(active).map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
            <Icon name="chevron_down" size={16} />
          </label>
          <button className="lookup" aria-label="Cari produk atau dokumen" onClick={() => find(true)}>
            <Icon name="search" size={16} />
            <span>Cari produk, SKU, atau dokumen</span>
          </button>
          <a href="#notif" className="square bell" aria-label={'Notifikasi, ' + unread + ' belum dibaca'}>
            <Icon name="bell" />
            {unread > 0 && <i />}
          </a>
          <details ref={menu}>
            <summary className="identity" aria-label="Menu akun">
              <span className="avatar">{accountName(user.name)}</span>
              <div>
                <strong>{user.name}</strong>
                <small>{local ? 'Demo lokal' : roles[user.role]}</small>
              </div>
              <Icon name="chevron_down" size={15} />
            </summary>
            <div
              className="menu box"
              onClick={() => {
                if (menu.current) menu.current.open = false;
              }}
            >
              <small>{user.email}</small>
              <small>
                {roles[user.role]} · {local ? 'Demo lokal' : 'Server'}
              </small>
              <hr />
              <a href="#settings">Pengaturan</a>
              <button onClick={leave}>{local ? 'Masuk ke server' : 'Keluar'}</button>
            </div>
          </details>
        </header>
        {children}
      </main>
      {search && <Finder close={() => find(false)} />}
    </div>
  );
}
