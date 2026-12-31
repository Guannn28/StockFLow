import { useState } from 'react';
import { go, useApp } from '../../app/state';
import { Button, Details, Field, Head, Select, Status, Summary, Title, useSubmit } from '../../components/ui';
import { active, locations, sum } from '../../lib/model';
import { check, findLot, transfer } from '../../lib/demo';
import { TransactionForm } from './TransactionForm';
import { useStockLot, EmptyStock, LotFields, LotBalance } from './StockLot';

export function TransferPage() {
  const { local } = useApp();
  return local ? <LocationTransfer /> : <TransactionForm type="TRANSFER" />;
}

function LocationTransfer() {
  const { data, w, user, warehouse, save } = useApp();
  const selection = useStockLot('B-02-01');
  const { p, l, qty, setQty } = selection;
  const [wh, target] = useState(w),
    [bin, setBin] = useState('A-01-03');
  const destination = l ? findLot(data, { ...l, warehouseId: wh, bin }) : undefined;
  const form = useSubmit((f) => {
    let receipt = 0;
    save((d) => {
      const src = findLot(d, l);
      check(src && src.quantity === l.quantity, 'Saldo berubah. Periksa kembali.');
      check(f.reason.trim(), 'Alasan wajib diisi.');
      receipt = transfer(d, user, src, wh, bin, +qty, f.reason);
    });
    go('moved/' + receipt);
  });
  if (!p || !l) return <EmptyStock />;
  return (
    <>
      <Title name="Transfer stok" hint={warehouse.name + ' · Pindahkan stok antarlokasi atau antargudang.'}>
        <Button to="stock">Kembali</Button>
      </Title>
      <form className="split" onSubmit={form.submit}>
        <div className="panel">
          <Head title="Asal dan tujuan">
            <Status value="Draf" />
          </Head>
          <div className="fields">
            <LotFields selection={selection} />
            <Select
              label="Gudang tujuan"
              value={wh}
              onChange={(s) => target(+s)}
              options={data.warehouses.filter(active).map((x) => [x.id, x.name])}
            />
            <Field
              label="Lokasi tujuan"
              list="bins"
              value={bin}
              onChange={(e) => setBin(e.target.value.toUpperCase())}
            />
            <datalist id="bins">
              {locations.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </datalist>
            <Field
              type="number"
              min={1}
              label={'Jumlah (' + p.unit + ')'}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
            <Field label="Alasan" name="reason" />
          </div>
          <div className="inset">Stok yang dialokasikan dan dikarantina tidak dapat dipindahkan.</div>
        </div>
        <Summary {...form} action="Konfirmasi transfer" title="Dampak transfer" cancel="stock">
          <LotBalance selection={selection} delta={-Number(qty)} />
          <hr />
          <strong>
            {data.warehouses.find((x) => x.id === wh)?.name} · {bin}
          </strong>
          <Details
            items={[
              ['Saldo batch', destination?.quantity || 0],
              ['Saldo baru', (destination?.quantity || 0) + Number(qty)],
              [
                'Total isi lokasi',
                sum(
                  data.lots.filter((x) => x.warehouseId === wh && x.bin === bin),
                  (x) => x.quantity,
                ) +
                  Number(qty) +
                  ' / 480',
              ],
            ]}
          />
        </Summary>
      </form>
    </>
  );
}
