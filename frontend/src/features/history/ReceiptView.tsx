import { useApp } from '../../app/state';
import { Button, Details, Icon, Link, Title } from '../../components/ui';
import { date, clock, doc, number, signed, sum, types, type Receipt } from '../../lib/model';
import { useQuery } from '../../lib/query';

export function ReceiptView({ name, backTo }: { name: string; backTo?: string }) {
  const { id, data, manager, local } = useApp();
  const res = useQuery<Receipt>(local ? '' : 'transactions/' + id);
  const r = local ? data.receipts.find((r) => r.id === +id) : res.value;
  if (!r)
    return (
      <div className="panel">
        {res.error || (local ? 'Pilih bukti dari riwayat mutasi.' : 'Memuat bukti…')}
        <Button to="ledger">Kartu stok</Button>
      </div>
    );
  const p = data.products.find((p) => p.id === r.productId),
    wh = (id: number) => data.warehouses.find((x) => x.id === id)?.name;
  // Reconstruct the warehouse balance at this receipt, excluding later movements.
  const warehouseBalances = local
    ? [...new Set(r.movements.map((m) => m.warehouseId))].map((warehouseId) => {
        const relevant = data.receipts
          .slice(data.receipts.indexOf(r))
          .filter((entry) => entry.productId === r.productId);
        const balance = sum(relevant, (entry) =>
          sum(
            entry.movements.filter((m) => m.warehouseId === warehouseId),
            (m) => m.delta,
          ),
        );
        return ['Stok fisik · ' + wh(warehouseId), number(balance) + ' ' + p?.unit] as [string, string];
      })
    : [];
  return (
    <>
      <Title tabs={false} name={name} hint={doc(r) + ' · ' + date(r.createdAt)}>
        <Button icon="printer" onClick={() => window.print()}>
          Cetak
        </Button>
      </Title>
      <section className="panel proof">
        <div className="row">
          <Icon name="check_circle" size={26} />
          <h2>
            {types[r.type]} · {doc(r)}
          </h2>
        </div>
        <Details
          items={[
            ['Produk', p?.name + ' · ' + p?.sku],
            ['Gudang', wh(r.warehouseId)],
            ['Jumlah', number(r.quantity) + ' ' + p?.unit],
            ['Referensi', r.reference],
            ['Petugas', r.actor],
            ['Waktu', date(r.createdAt) + ' · ' + clock(r.createdAt) + ' WIB'],
          ]}
        />
        {r.batch && <Details items={[['Batch', r.batch], ...warehouseBalances]} />}
        {r.party && <Details items={[['Mitra', r.party]]} />}
        {r.tracking && <Details items={[['Resi', r.tracking]]} />}
        {r.movements.map((m, i) => (
          <div className="inset stack" key={i}>
            <strong>
              {wh(m.warehouseId)} {m.bin && ' · ' + m.bin}
            </strong>
            <Details
              items={[
                ['Saldo sebelumnya', number(m.balanceBefore)],
                ['Mutasi', signed(m.delta)],
                [m.bin ? 'Saldo akhir batch di lokasi' : 'Saldo akhir', number(m.balanceAfter)],
              ]}
            />
          </div>
        ))}
        {r.notes && <p>{r.notes}</p>}
        {r.originalId && <Link to={'receipt/' + r.originalId}>Bukti asal #{r.originalId}</Link>}
        {r.correctionIds?.map((n) => (
          <Link key={n} to={'receipt/' + n}>
            Koreksi #{n}
          </Link>
        ))}
        <div className="row">
          {local && (
            <Button to={backTo ?? (doc(r).startsWith('RT-') ? 'returns' : 'stock')}>Kembali ke daftar</Button>
          )}
          {manager && !local && (
            <Button to={(r.type === 'TRANSFER' ? 'transfer' : 'adjust') + '/' + r.productId + '/' + r.id}>
              Koreksi transaksi
            </Button>
          )}
          <Button primary to={'ledger/' + r.productId}>
            Lihat kartu stok
          </Button>
        </div>
      </section>
    </>
  );
}
