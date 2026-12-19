'use client';

import { useState } from 'react';
import { Chart, type Series } from '@/components/Chart';

type Props = { measures: { key: string; label: string }[]; data: Record<string, Series[]>; initial: string };

// All measures arrive with the page, so picking one is instant: no server round trip.
export function BodyChart({ measures, data, initial }: Props) {
  const [key, setKey] = useState(initial);
  const sel = measures.find((m) => m.key === key) ?? measures[0];
  const pick = (k: string) => { setKey(k); history.replaceState(null, '', `/body?m=${k}`); };
  return (
    <>
      <div className="chips" role="tablist">
        {measures.map((m) => (
          <a key={m.key} href={`/body?m=${m.key}`} role="tab" aria-selected={m.key === sel.key} className={m.key === sel.key ? 'on' : ''}
            onClick={(e) => { e.preventDefault(); pick(m.key); }}>{m.label}</a>
        ))}
      </div>
      <div className="card">
        <h2>{sel.label}</h2>
        <Chart series={data[sel.key]} unit="cm" />
      </div>
    </>
  );
}
