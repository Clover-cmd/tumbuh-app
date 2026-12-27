import type { PlantKind } from '../domain';
import { growthStage } from '../domain';

const palette: Record<PlantKind, { leaf: string; leaf2: string; bloom: string }> = {
  pohon: { leaf: '#2f6b4f', leaf2: '#5b9a68', bloom: '#e9b44c' },
  bunga: { leaf: '#3d7a52', leaf2: '#79a86b', bloom: '#c96f4a' },
  buah: { leaf: '#2e6f5e', leaf2: '#6aa84f', bloom: '#d95d39' },
  herba: { leaf: '#4c956c', leaf2: '#8fbc94', bloom: '#f2c14e' },
};

export default function Plant({ progress, kind, label }: { progress: number; kind: PlantKind; label: string }) {
  const p = Math.min(100, Math.max(0, progress));
  const stage = growthStage(p);
  const c = palette[kind];
  const top = 176 - Math.max(18, p * 1.18);
  const leafCount = p <= 0 ? 0 : Math.max(3, Math.round(3 + p / 7));
  const leaves = Array.from({ length: leafCount }, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const t = leafCount === 1 ? 1 : i / (leafCount - 1);
    const baseY = 178 - t * (178 - top - 8);
    const len = 30 + p * 0.34 + (i % 3) * 5;
    const tipX = 110 + side * len;
    const tipY = baseY - 18 - (i % 3) * 5;
    const midX = 110 + side * len * 0.48;
    return (
      <g key={i}>
        <path d={`M110 ${baseY} Q ${midX} ${baseY - 8} ${tipX} ${tipY}`} stroke="#386641" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d={`M${tipX} ${tipY} C ${tipX - side * 26} ${tipY - 18}, ${110 + side * 18} ${baseY - 24}, 110 ${baseY} C ${110 + side * 24} ${baseY + 3}, ${tipX - side * 18} ${tipY + 16}, ${tipX} ${tipY} Z`}
          fill={i % 2 ? c.leaf2 : c.leaf} opacity="0.95" />
      </g>
    );
  });
  const canopy = p >= 25 ? (
    <g opacity="0.20" fill={c.leaf}>
      <ellipse cx="110" cy={top + 34} rx={42 + p * 0.28} ry={30 + p * 0.20} />
      <ellipse cx={78 - p * 0.08} cy={top + 52} rx={28 + p * 0.16} ry={22 + p * 0.12} />
      <ellipse cx={142 + p * 0.08} cy={top + 52} rx={28 + p * 0.16} ry={22 + p * 0.12} />
    </g>
  ) : null;
  const blooms = stage === 'kuncup' || stage === 'panen'
    ? Array.from({ length: stage === 'panen' ? 8 : 4 }, (_, i) => {
        const angle = (i / 8) * Math.PI * 2 + 0.35;
        const r = stage === 'panen' ? 42 : 26;
        const x = 110 + Math.cos(angle) * r;
        const y = top + 38 + Math.sin(angle) * r * 0.66;
        return kind === 'buah'
          ? <g key={i}><circle cx={x} cy={y} r={stage === 'panen' ? 11 : 8} fill={c.bloom} /><path d={`M${x} ${y - 10} q4 -8 12 -8`} stroke={c.leaf} strokeWidth="3" fill="none" strokeLinecap="round" /></g>
          : <g key={i} fill={c.bloom}><circle cx={x} cy={y - 8} r="7" /><circle cx={x + 8} cy={y} r="7" /><circle cx={x} cy={y + 8} r="7" /><circle cx={x - 8} cy={y} r="7" /><circle cx={x} cy={y} r="4.5" fill="#fff3c4" /></g>;
      })
    : null;
  return (
    <svg className="plant" viewBox="0 0 220 220" role="img" aria-label={`${label}, tumbuh ${Math.round(p)} persen`}>
      <ellipse cx="110" cy="196" rx="74" ry="14" fill="#d8c7a3" />
      <path d="M40 196 C70 179 150 179 180 196 C150 208 70 208 40 196Z" fill="#8a6844" />
      <path d="M58 195 C82 188 138 188 162 195" stroke="#6f5136" strokeWidth="4" fill="none" strokeLinecap="round" />
      {p <= 0 ? (
        <g><ellipse cx="110" cy="186" rx="14" ry="9" fill="#7a5230" transform="rotate(-18 110 186)" /><path d="M101 182 C108 178 115 178 120 182" stroke="#a97c50" strokeWidth="3" fill="none" strokeLinecap="round" /></g>
      ) : (
        <>
          {canopy}
          <path d={`M110 192 C105 ${176 - p * 0.28}, 115 ${154 - p * 0.48}, 110 ${top + 16}`} stroke="#386641" strokeWidth={6 + p / 24} fill="none" strokeLinecap="round" />
          {leaves}
          {blooms}
        </>
      )}
    </svg>
  );
}
