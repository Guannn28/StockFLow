import { useApp, csv } from '../../app/state';
import { Button, Link, Metrics, Table, Title } from '../../components/ui';
import { date, day, number, sum, signed } from '../../lib/model';
import { useStockTrend, StockTrend } from './StockTrend';

export function ReportPage() {
  const { data, w, local, warehouse, allowed } = useApp();
  const trend = useStockTrend();
  const { days, series, source } = trend;
  const counts = local
    ? data.adjustments
        .filter(
          (x) =>
            x.warehouseId === w && x.source.startsWith('OP-') && x.status !== 'Ditolak' && x.date >= days[0],
        )
        .map((a) => [a.expected, Math.abs(a.delta)])
    : source
        .filter((r) => r.type === 'COUNT')
        .map((r) => [r.expectedQuantity || 0, Math.abs(r.movements[0].delta)]);
  const expected = sum(counts, (c) => c[0]);
  const accuracy = expected
    ? number(Math.max(0, Math.round((1 - sum(counts, (c) => c[1]) / expected) * 1000) / 10)) + '%'
    : '—';
  const inc = sum(series, (s) => s.incoming),
    out = sum(series, (s) => s.outgoing);
  const download = () =>
    csv('laporan', [
      ['Tanggal', 'Masuk', 'Keluar', 'Perubahan bersih'],
      ...series.map((x) => [x.day, x.incoming, x.outgoing, x.incoming - x.outgoing]),
    ]);
  return (
    <>
      <Title name="Laporan gudang" hint={date(days[0]) + ' – ' + date(day()) + ' · ' + warehouse.name}>
        <Button to="ledger">Kartu stok</Button>
        <Button primary icon="download" disabled={trend.loading} onClick={download}>
          Ekspor laporan
        </Button>
      </Title>
      <Metrics
        items={[
          ['Barang masuk', inc, 'unit'],
          ['Barang keluar', out, 'unit'],
          ['Perubahan bersih', signed(inc - out), 'unit'],
          ['Akurasi stok opname', accuracy],
        ]}
      />
      <div className="columns">
        <StockTrend {...trend} />
        <section className="panel">
          <h2>Laporan operasional</h2>
          {[
            ['stock', 'Saldo per SKU'],
            ['ledger', 'Riwayat mutasi'],
            ['batch', 'Batch & kedaluwarsa'],
            ['zones', 'Pemakaian lokasi'],
            ['audit', 'Log aktivitas'],
          ]
            .filter(([key]) => allowed(key))
            .map(([key, name]) => (
              <Link key={key} to={key} arrow>
                {name}
              </Link>
            ))}
        </section>
      </div>
      <section className="panel">
        <h2>Rekap mutasi</h2>
        <Table
          compact
          cols={['Tanggal', 'Masuk', 'Keluar', 'Perubahan bersih']}
          numeric={[1, 2, 3]}
          rows={series.map((s) => [
            date(s.day),
            number(s.incoming),
            number(s.outgoing),
            signed(s.incoming - s.outgoing),
          ])}
        />
      </section>
    </>
  );
}
