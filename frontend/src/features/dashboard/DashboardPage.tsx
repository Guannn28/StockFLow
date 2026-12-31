import { useApp } from '../../app/state';
import { Button, Head, Link, Metrics, Status, Table, Title } from '../../components/ui';
import { date, clock, number, sum, totals, zones, doc, types } from '../../lib/model';
import { Alerts } from './Alerts';
import { useStockTrend, StockTrend } from './StockTrend';

function Activity() {
  const { data, w, local } = useApp();
  const cols = ['Dokumen', 'Aktivitas', 'Petugas', 'Waktu'];
  const rows = local
    ? data.audit
        .filter((a) => a.warehouseId === w)
        .slice(0, 4)
        .map((a) => [a.reference, a.action, a.actor, clock(a.createdAt)])
    : data.receipts.map((r) => [
        <Link to={'receipt/' + r.id}>{doc(r)}</Link>,
        types[r.type],
        r.actor,
        clock(r.createdAt),
      ]);
  return (
    <section className="panel recent">
      <Head title="Aktivitas terbaru">
        <Link arrow to="ledger">
          Kartu stok
        </Link>
      </Head>
      <Table compact cols={cols} rows={rows} empty="Belum ada transaksi di gudang ini" />
    </section>
  );
}

function Capacity() {
  const { data, w } = useApp(),
    z = zones(data, w),
    used = sum(z, (x) => x.used);
  return (
    <section className="panel capacity">
      <Head title="Kapasitas gudang">
        <Link arrow to="zones">
          Zona & rak
        </Link>
      </Head>
      <div className="row">
        <strong className="big">{Math.round(used / 12)}%</strong>
        <p>{number(used)} dari 1.200 lokasi terisi</p>
      </div>
      {z.map((zone) => (
        <a key={zone.code} href={'#bins/' + zone.code + '-01'}>
          <div className="between">
            <span>
              Zona {zone.code}　·　{zone.name}
            </span>
            <strong>{zone.pct}%</strong>
          </div>
          <div className="track">
            <div
              style={{ width: zone.pct + '%', background: zone.pct > 85 ? 'var(--accent)' : 'var(--teal)' }}
            />
          </div>
        </a>
      ))}
    </section>
  );
}

export function DashboardPage() {
  const { data, w, local, rows, dash } = useApp();
  const trend = useStockTrend();
  const now = new Date().toISOString();
  const t = totals(rows);
  const strip: [string, number, string, string][] = [
    ['Stok fisik', t.physical, rows.length + ' SKU aktif', 'stock'],
    ['Tersedia', t.available, 'Siap dialokasikan', 'stock'],
    [
      'Dialokasikan',
      t.held,
      data.orders.filter((o) => o.warehouseId === w && !o.inbound && o.stage !== 'sent').length +
        ' pesanan aktif',
      'so',
    ],
    ['Karantina', t.blocked, 'Menunggu pemeriksaan', 'retout'],
  ];
  return (
    <>
      <Title
        name="Ringkasan gudang"
        hint={
          <>
            {date(now, true)}
            <span className="separator">　•　</span>
            <time dateTime={now}>Diperbarui pukul {clock(now)} WIB</time>
          </>
        }
      >
        <Button to={local ? 'report' : 'outgoing'} icon={local ? 'chart_bar' : 'arrow_up_right'}>
          {local ? 'Lihat laporan' : 'Barang keluar'}
        </Button>
        <Button primary to={local ? 'receive' : 'incoming'} icon="arrow_down_left">
          Terima barang
        </Button>
      </Title>
      {local ? (
        <section className="box strip">
          {strip.map(([label, n, hint, to]) => (
            <a key={label} href={'#' + to}>
              <span>{label}</span>
              <strong>{number(n)}</strong>
              <small>{hint}</small>
            </a>
          ))}
        </section>
      ) : (
        <Metrics
          items={[
            ['SKU aktif', dash!.activeSkus, '', 'products'],
            ['Habis', dash!.outOfStock, '', 'stock/Habis'],
            ['Menipis', dash!.lowStock, '', 'stock/Menipis'],
            ['Transaksi hari ini', dash!.transactionsToday, '', 'ledger/today'],
          ]}
        />
      )}
      <div className="columns">
        <StockTrend {...trend} />
        {local ? (
          <Capacity />
        ) : (
          <section className="panel">
            <h2>Posisi stok</h2>
            {['Tersedia', 'Menipis', 'Habis'].map((s) => (
              <a className="between inset" key={s} href={'#stock/' + s}>
                <Status value={s} />
                <strong>{rows.filter((r) => r.status === s).length} SKU</strong>
              </a>
            ))}
          </section>
        )}
      </div>
      <div className="columns">
        <Activity />
        <section className="panel actions">
          <Head title="Perlu tindakan">
            <Link to="notif" arrow>
              Lihat semua
            </Link>
          </Head>
          <Alerts />
        </section>
      </div>
    </>
  );
}
