import { useState } from 'react';
import { useApp } from '../../app/state';
import { Select } from '../../components/ui';
import { check, findLot } from '../../lib/demo';
import { ReturnForm } from './ReturnForm';

export function VendorReturnPage() {
  const { rows } = useApp();
  const options = rows.filter((x) => x.blocked);
  const [pid, set] = useState(0);
  const [key, pick] = useState('');
  const p = options.find((x) => x.id === pid) || options[0];
  const lots = p?.places.filter((l) => l.blocked > 0) || [],
    lot = lots.find((l) => l.bin + '/' + l.batch === key) || lots[0];
  return (
    <ReturnForm
      incoming={false}
      options={options}
      p={p}
      select={(v) => {
        set(v);
        pick('');
      }}
      limit={lot?.blocked}
      resolveLot={(d) => {
        const source = findLot(d, lot);
        check(source, 'Pilih batch karantina yang tersedia.');
        return source;
      }}
    >
      {lot && (
        <Select
          label="Lokasi / batch"
          options={lots.map((l) => [l.bin + '/' + l.batch, l.bin + ' / ' + l.batch + ' · ' + l.blocked])}
          value={lot.bin + '/' + lot.batch}
          onChange={pick}
        />
      )}
    </ReturnForm>
  );
}
