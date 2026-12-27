import { formatIDR } from '../domain';

export interface Point { label: string; value: number; }
export interface Bar { label: string; a: number; b?: number; }

const short = (v: number) => v >= 1_000_000 ? `${(v / 1_000_000).toFixed(v >= 10_000_000 ? 0 : 1)} jt` : v >= 1000 ? `${Math.round(v / 1000)} rb` : `${Math.round(v)}`;

export function LineChart({ title, points, color = '#2f6b4f' }: { title: string; points: Point[]; color?: string }) {
  const width = 640, height = 240, pad = 42;
  const max = Math.max(1, ...points.map((p) => p.value));
  const coords = points.map((p, i) => [pad + (i * (width - pad * 2)) / Math.max(1, points.length - 1), height - pad - (p.value / max) * (height - pad * 2)] as const);
  const path = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = `${path} L${width - pad} ${height - pad} L${pad} ${height - pad} Z`;
  return (
    <figure className="chart-card">
      <figcaption><strong>{title}</strong><span>{points.length ? formatIDR(points[points.length - 1].value) : 'Belum ada data'}</span></figcaption>
      {points.length < 2 ? <p className="empty-note">Tambahkan setoran untuk melihat garis pertumbuhan.</p> : (
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
          {[0.25, 0.5, 0.75, 1].map((f) => <g key={f}><line x1={pad} x2={width - pad} y1={height - pad - f * (height - pad * 2)} y2={height - pad - f * (height - pad * 2)} stroke="#e2dccb" /><text x="4" y={height - pad - f * (height - pad * 2) + 4}>{short(max * f)}</text></g>)}
          <path d={area} fill={color} opacity="0.13" /><path d={path} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {coords.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" fill="#fffdf6" stroke={color} strokeWidth="3"><title>{points[i].label}: {formatIDR(points[i].value)}</title></circle>)}
          <text x={pad} y={height - 12}>{points[0].label}</text><text x={width - pad} y={height - 12} textAnchor="end">{points[points.length - 1].label}</text>
        </svg>
      )}
    </figure>
  );
}

export function BarChart({ title, bars, legendA, legendB }: { title: string; bars: Bar[]; legendA: string; legendB?: string }) {
  const width = 640, height = 250, pad = 42;
  const max = Math.max(1, ...bars.flatMap((b) => [b.a, b.b ?? 0]));
  const slot = (width - pad * 2) / Math.max(1, bars.length);
  return (
    <figure className="chart-card">
      <figcaption><strong>{title}</strong><span><i className="swatch green" />{legendA}{legendB ? <><i className="swatch clay" />{legendB}</> : null}</span></figcaption>
      {!bars.length ? <p className="empty-note">Belum ada data untuk grafik ini.</p> : (
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
          {[0.5, 1].map((f) => <g key={f}><line x1={pad} x2={width - pad} y1={height - pad - f * (height - pad * 2)} y2={height - pad - f * (height - pad * 2)} stroke="#e2dccb" /><text x="4" y={height - pad - f * (height - pad * 2) + 4}>{short(max * f)}</text></g>)}
          {bars.map((bar, i) => {
            const x = pad + i * slot + slot * 0.18;
            const bw = legendB ? slot * 0.28 : slot * 0.58;
            const ha = (bar.a / max) * (height - pad * 2);
            const hb = ((bar.b ?? 0) / max) * (height - pad * 2);
            return <g key={bar.label}>
              <rect x={x} y={height - pad - ha} width={bw} height={ha} rx="5" fill="#2f6b4f"><title>{bar.label} {legendA}: {formatIDR(bar.a)}</title></rect>
              {legendB ? <rect x={x + bw + 5} y={height - pad - hb} width={bw} height={hb} rx="5" fill="#c96f4a"><title>{bar.label} {legendB}: {formatIDR(bar.b ?? 0)}</title></rect> : null}
              <text x={x + slot * 0.32} y={height - 14} textAnchor="middle">{bar.label}</text>
            </g>;
          })}
        </svg>
      )}
    </figure>
  );
}

export function CategoryBars({ title, items }: { title: string; items: Point[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <section className="chart-card">
      <div className="chart-head"><strong>{title}</strong><span>{items.length} kategori</span></div>
      {!items.length ? <p className="empty-note">Belum ada pengeluaran tercatat.</p> : items.map((item) => (
        <div className="category-row" key={item.label}>
          <span>{item.label}</span><div><i style={{ width: `${Math.max(3, (item.value / max) * 100)}%` }} /></div><strong>{formatIDR(item.value)}</strong>
        </div>
      ))}
    </section>
  );
}
