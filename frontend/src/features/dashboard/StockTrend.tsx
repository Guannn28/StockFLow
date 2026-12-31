import { useApp } from '../../app/state';
import { Button, Head } from '../../components/ui';
import { date, day, offset, number, sum, type Receipt } from '../../lib/model';
import { useQuery } from '../../lib/query';

export function useStockTrend() {
  const { data, w, local } = useApp();
  const days = Array.from({ length: 7 }, (_, i) => offset(i - 6));
  const { value, error, retry } = useQuery<Receipt[]>(
    local ? '' : 'history?warehouseId=' + w + '&from=' + days[0],
    true,
  );
  const source = local ? data.receipts : value || [];
  const series = days.map((d) => {
    const moves = source
      .filter((r) => day(r.createdAt) === d)
      .flatMap((r) => r.movements)
      .filter((m) => m.warehouseId === w);
    return {
      day: d,
      incoming: sum(moves, (x) => Math.max(x.delta, 0)),
      outgoing: sum(moves, (x) => Math.max(-x.delta, 0)),
    };
  });
  return { days, series, source, loading: !local && !value, error, retry };
}

export function StockTrend({ days, series, error, retry, loading }: ReturnType<typeof useStockTrend>) {
  const high = Math.max(4, ...series.flatMap((d) => [d.incoming, d.outgoing]));
  const step = 10 ** Math.floor(Math.log10(high / 4)),
    max = Math.ceil(high / 4 / step) * step * 4;
  return (
    <section className="panel trend">
      <Head title="Pergerakan stok">
        <div className="legend row">
          <span>Masuk</span>
          <span>Keluar</span>
        </div>
      </Head>
      {error ? (
        <div role="alert">
          {error}
          <Button onClick={retry}>Coba lagi</Button>
        </div>
      ) : loading ? (
        <p role="status">Memuat mutasi…</p>
      ) : (
        <div className="graph">
          <div className="axis">
            {[4, 3, 2, 1, 0].map((i) => (
              <span key={i}>{number((max * i) / 4)}</span>
            ))}
          </div>
          <div className="bars">
            <div className="gridlines">
              {days.slice(0, 5).map((d) => (
                <i key={d} />
              ))}
            </div>
            {series.map((s) => (
              <a
                key={s.day}
                href={'#ledger/day/' + s.day}
                aria-label={date(s.day) + ', masuk ' + s.incoming + ', keluar ' + s.outgoing}
              >
                <div>
                  <i style={{ height: (s.incoming * 100) / max + '%' }} />
                  <i style={{ height: (s.outgoing * 100) / max + '%' }} />
                </div>
                <small>{date(s.day).slice(0, -5)}</small>
                <span className="tip">
                  Masuk {number(s.incoming)} · Keluar {number(s.outgoing)}
                </span>
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
