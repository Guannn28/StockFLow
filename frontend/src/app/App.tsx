import { useEffect, useRef, useState } from 'react';
import { Context, allowedPage, go, mobile, type Alert, type Prefs } from './state';
import { api, load } from '../lib/api';
import { demoKey, seed } from '../lib/demo';
import { day, daysLeft, inventory, type Data } from '../lib/model';
import { Shell } from './Shell';
import { Button, Failure } from '../components/ui';
import { LoginPage } from '../features/auth/LoginPage';
import { MissingPage } from './MissingPage';
import { resolvePage } from './routes';

function readDemo() {
  const saved = localStorage.getItem(demoKey);
  if (saved) return JSON.parse(saved) as Data;
  const data = seed();
  localStorage.setItem(demoKey, JSON.stringify(data));
  return data;
}
function hash() {
  return location.hash.slice(1) || 'dash';
}
type Mode = 'login' | 'server' | 'demo';
type Snapshot = Awaited<ReturnType<typeof load>>;
export function App() {
  const [mode, setMode] = useState<Mode>(() =>
    sessionStorage.getItem('sf.session')
      ? 'server'
      : sessionStorage.getItem('sf.mode') === 'demo' ||
          (import.meta.env.DEV && !sessionStorage.getItem('sf.mode'))
        ? 'demo'
        : 'login',
  );
  const local = mode === 'demo';
  const [route, setRoute] = useState(hash),
    [expired, setExpired] = useState(false),
    [snapshot, show] = useState<Snapshot>(),
    [dataLocal, write] = useState(() => (local ? readDemo() : null));
  const [error, fail] = useState(''),
    [message, toast] = useState(''),
    [version, bump] = useState(0);
  const [selected, select] = useState(0),
    [read, setRead] = useState('');
  const generation = useRef(0);
  const data = local ? dataLocal : snapshot?.data,
    user = local ? dataLocal?.users[0] : snapshot?.user;
  const prefKey = 'sf.prefs.' + mode + '.' + user?.id;
  const prefs: Prefs = JSON.parse(localStorage.getItem(prefKey) || 'null') || {
    stock: true,
    expiry: 30,
    notify: true,
    home: 1,
  };
  const w = local
    ? data?.warehouses.find((x) => x.id === (selected || prefs.home) && x.active)?.id ||
      data?.warehouses.find((x) => x.active)?.id ||
      0
    : snapshot?.w || 0;
  const [page, id = '', param = ''] = route.split('/');
  async function refresh(next = selected || w) {
    const key = ++generation.current;
    fail('');
    try {
      let value = await load(next);
      if (!next) {
        const home = JSON.parse(localStorage.getItem('sf.prefs.server.' + value.user.id) || 'null')?.home;
        if (home && home !== value.w) value = await load(home);
      }
      if (key === generation.current) show(value);
    } catch (e) {
      if (key === generation.current) fail((e as Error).message);
    }
  }
  function reset(next: Mode) {
    generation.current++;
    show(undefined);
    select(0);
    setRead('');
    fail('');
    toast('');
    sessionStorage.setItem('sf.mode', next);
    setMode(next);
  }
  function logout(expired = false) {
    sessionStorage.removeItem('sf.session');
    setExpired(expired);
    reset('login');
    go('dash');
  }
  useEffect(() => {
    const change = () => {
      setRoute(hash());
      window.scrollTo(0, 0);
    };
    const expire = () => logout(true);
    const sync = (e: StorageEvent) => {
      if (e.key === demoKey && mode === 'demo') write(readDemo());
    };
    window.addEventListener('hashchange', change);
    window.addEventListener('sf-expired', expire);
    window.addEventListener('storage', sync);
    if (mode === 'server') void refresh();
    return () => {
      window.removeEventListener('hashchange', change);
      window.removeEventListener('sf-expired', expire);
      window.removeEventListener('storage', sync);
    };
  }, [mode]);
  useEffect(() => {
    if (mode !== 'server' || !snapshot) return;
    const onFocus = () => {
      if (!document.querySelector('form,dialog[open]')) void refresh(w);
    };
    window.addEventListener('focus', onFocus);
    const recheck = () => void refresh(w);
    window.addEventListener('sf-access-changed', recheck);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('sf-access-changed', recheck);
    };
  }, [mode, w, !!snapshot]);
  useEffect(() => {
    if (message) {
      const timeout = setTimeout(() => toast(''), 3200);
      return () => clearTimeout(timeout);
    }
  }, [message]);
  useEffect(() => {
    document.title = (document.querySelector('h1')?.textContent || 'Gudang') + ' · StockFlow';
  }, [route, mode, !!data]);
  if (mode === 'login')
    return (
      <LoginPage
        expired={expired}
        enter={(demo) => {
          if (demo) write(readDemo());
          reset(demo ? 'demo' : 'server');
          go('dash');
        }}
      />
    );
  if (!data || !user)
    return (
      <div className="login">
        <div className="panel" role="status">
          {error ? (
            <>
              <Failure message={error} />
              <Button onClick={() => refresh()}>Coba lagi</Button>
              <Button onClick={() => logout()}>Kembali</Button>
            </>
          ) : (
            'Memuat gudang…'
          )}
        </div>
      </div>
    );
  const warehouse = data.warehouses.find((x) => x.id === w) || {
    id: 0,
    active: false,
    name: 'Belum ada gudang',
    code: '',
  };
  const rows = inventory(data, w, local),
    manager = user.role !== 'STAFF',
    admin = user.role === 'ADMIN';
  const alerts: Alert[] = [];
  const low = rows.filter((r) => r.status !== 'Tersedia').length;
  const exp = new Set(
    data.lots
      .filter((l) => l.warehouseId === w && l.quantity && daysLeft(l.expiry) <= prefs.expiry)
      .map((l) => l.batch),
  ).size;
  const pending = data.adjustments.filter((a) => a.warehouseId === w && a.status === 'Menunggu');
  if (prefs.stock && low)
    alerts.push({
      title: low + ' produk menipis atau habis',
      hint: 'Periksa stok minimum',
      page: 'stock/low',
      icon: 'alert_triangle',
      tone: 'warn',
    });
  if (exp)
    alerts.push({
      title: exp + ' batch perlu diperiksa',
      hint: 'Periksa tanggal kedaluwarsa',
      page: 'batch/soon',
      icon: 'clock',
      tone: 'bad',
    });
  if (manager && pending.length)
    alerts.push({
      title: pending.length + ' penyesuaian menunggu persetujuan',
      hint: 'Tinjau selisih stok',
      page: 'approval',
      icon: 'shield',
      tone: 'info',
    });
  const signature = day() + w + JSON.stringify(alerts),
    readKey = prefKey + '.read.' + w;
  const unread = prefs.notify && (read || localStorage.getItem(readKey)) !== signature ? alerts.length : 0;
  const allowed = (p: string) => allowedPage(p, local, user);
  const state = {
    data,
    user,
    warehouse,
    rows,
    w,
    page,
    id,
    param,
    local,
    admin,
    manager,
    dash: snapshot?.dash,
    allowed,
    prefs,
    alerts,
    unread,
    toast,
    setPrefs: (p: Prefs) => {
      localStorage.setItem(prefKey, JSON.stringify(p));
      bump(version + 1);
    },
    markRead: () => {
      setRead(signature);
      localStorage.setItem(readKey, signature);
    },
    leave: async () => {
      if (!local)
        try {
          await api('auth/logout', {});
        } catch (e) {
          toast((e as Error).message);
          return;
        }
      logout();
    },
    switchWarehouse: async (n: number, target = 'dash') => {
      select(n);
      setRead('');
      if (!local) {
        show(undefined);
        await refresh(n);
      }
      go(target);
    },
    refresh: async () => {
      if (!local) await refresh(w);
    },
    save: (fn: (d: Data) => void) => {
      if (!local) throw Error('Gunakan API untuk data server.');
      const next = structuredClone(data);
      fn(next);
      if (JSON.stringify(data) !== localStorage.getItem(demoKey)) {
        write(readDemo());
        throw Error('Data di tab lain berubah. Periksa ulang sebelum menyimpan.');
      }
      localStorage.setItem(demoKey, JSON.stringify(next));
      write(next);
    },
  };
  const Page = allowed(page) ? resolvePage(page) : MissingPage;
  return (
    <Context.Provider value={state}>
      {mobile.includes(page) && local ? (
        <main key={route + w}>
          <Page />
        </main>
      ) : (
        <Shell>
          <div className="content" key={route + '-' + w}>
            {error && (
              <div role="alert" className="feedback bad between">
                {error}
                <Button onClick={() => refresh()}>Coba lagi</Button>
              </div>
            )}
            <Page />
          </div>
        </Shell>
      )}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </Context.Provider>
  );
}
