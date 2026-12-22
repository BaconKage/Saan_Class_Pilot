import type { ReactNode } from "react";

/**
 * Drawings for the diagram library (src/lib/diagrams.ts), all on a 240 x 160 canvas.
 * Line colours follow the slide theme (var(--ink2)); fills are mid-tones that read on light and dark themes.
 */
const RED = "#d6574f", BLUE = "#5680c2", PINK = "#e8a598", ROSE = "#d98577", GREEN = "#6aa966", DEEP = "#3f8250", LIME = "#a9cf8b";
const SUN = "#f0b43c", SKY = "#7db9de", WATER = "#4e9bcb", EARTH = "#a0714b", SAND = "#d9b382", STONE = "#8d8a86", VIOLET = "#8a6bbf", GLASS = "#9fd0e6";

const P = ({ d, f = "none", o = 1, w = 1.3, s = "var(--ink2)", dash, cap = "round" }: { d: string; f?: string; o?: number; w?: number; s?: string; dash?: string; cap?: "round" | "butt" }) => (
  <path d={d} fill={f} fillOpacity={o} stroke={s} strokeWidth={w} strokeDasharray={dash} strokeLinecap={cap} strokeLinejoin="round" />
);
const C = ({ x, y, r, f = "none", o = 1, w = 1.2, s = "var(--ink2)" }: { x: number; y: number; r: number; f?: string; o?: number; w?: number; s?: string }) => (
  <circle cx={x} cy={y} r={r} fill={f} fillOpacity={o} stroke={s} strokeWidth={w} />
);
const E = ({ x, y, rx, ry, f = "none", o = 1, w = 1.2, s = "var(--ink2)", rot = 0 }: { x: number; y: number; rx: number; ry: number; f?: string; o?: number; w?: number; s?: string; rot?: number }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={f} fillOpacity={o} stroke={s} strokeWidth={w} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined} />
);
const T = ({ x, y, children, size = 9, a = "middle", c = "var(--ink)", b = 600 }: { x: number; y: number; children: ReactNode; size?: number; a?: "start" | "middle" | "end"; c?: string; b?: number }) => (
  <text x={x} y={y} fontSize={size} textAnchor={a} fill={c} fontWeight={b}>{children}</text>
);
/** Arrow drawn as a line with its own head, so it needs no shared marker ids. */
function Arrow({ x1, y1, x2, y2, c = "var(--acc)", w = 1.8, h = 5 }: { x1: number; y1: number; x2: number; y2: number; c?: string; w?: number; h?: number }) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (d: number) => `${(x2 - h * Math.cos(a + d)).toFixed(1)},${(y2 - h * Math.sin(a + d)).toFixed(1)}`;
  return <path d={`M${x1},${y1} L${x2},${y2} M${p(0.5)} L${x2},${y2} L${p(-0.5)}`} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
}
const Tube = ({ d, c, w }: { d: string; c: string; w: number }) => (
  <>
    <path d={d} fill="none" stroke="var(--ink2)" strokeWidth={w + 2} strokeLinecap="butt" strokeLinejoin="round" />
    <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="butt" strokeLinejoin="round" />
  </>
);
const Mito = ({ x, y, r = 0 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <E x={0} y={0} rx={13} ry={7} f="#e58f4e" o={0.85} />
    <path d="M-9 0c1-5 3-5 4 0s3 5 4 0 3-5 4 0 3 5 5 0" fill="none" stroke="#8b4513" strokeWidth={1.1} strokeLinecap="round" />
  </g>
);
const Golgi = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke={VIOLET} strokeWidth={2.6} strokeLinecap="round">
    <path d="M-12-6q12 7 24 0M-10-1q10 6 20 0M-8 4q8 5 16 0" />
    <circle cx={15} cy={-2} r={1.8} fill={VIOLET} stroke="none" /><circle cx={13} cy={5} r={1.5} fill={VIOLET} stroke="none" />
  </g>
);
const Bulb = ({ x, y, r = 8 }: { x: number; y: number; r?: number }) => (
  <g>
    <C x={x} y={y} r={r} f={SUN} o={0.35} w={1.5} />
    <P d={`M${x - r * 0.7},${y - r * 0.7}L${x + r * 0.7},${y + r * 0.7}M${x + r * 0.7},${y - r * 0.7}L${x - r * 0.7},${y + r * 0.7}`} w={1.5} />
  </g>
);
const Meter = ({ x, y, t }: { x: number; y: number; t: string }) => (
  <g><circle cx={x} cy={y} r={9} fill="var(--card)" stroke="var(--ink2)" strokeWidth={1.5} /><T x={x} y={y + 3.4} size={10}>{t}</T></g>
);
/** Cell: long line = positive. */
const Cell = ({ x, y }: { x: number; y: number }) => (
  <g><rect x={x - 3} y={y - 2} width={6} height={4} fill="var(--bg-solid)" /><P d={`M${x - 3},${y - 10}V${y + 10}`} w={1.8} /><P d={`M${x + 3},${y - 5}V${y + 5}`} w={3.4} cap="butt" /></g>
);

function particles(n: number, x0: number, y0: number, dx: number, dy: number, cols: number, r = 4.6, c = BLUE) {
  return Array.from({ length: n }, (_, k) => <C key={k} x={x0 + (k % cols) * dx} y={y0 + Math.floor(k / cols) * dy} r={r} f={c} w={0.8} />);
}

export const ART: Record<string, ReactNode> = {
  heart: (
    <>
      <Tube d="M68 92V150" c={BLUE} w={11} />
      <Tube d="M86 60V8" c={BLUE} w={12} />
      <Tube d="M164 62H194M162 74H192" c={RED} w={7} />
      <Tube d="M130 62C128 34 132 16 152 16 170 16 174 28 174 44" c={RED} w={13} />
      <P d="M121 52C98 32 62 44 60 76c-2 30 30 58 66 78 32-20 56-48 54-78C178 44 146 34 121 52z" f={ROSE} w={1.6} />
      <P d="M70 74C68 54 88 46 110 58l2 20-34 8c-5-2-7-6-8-12z" f={BLUE} />
      <P d="M78 92l36-8 8 56C100 128 82 112 78 92z" f={BLUE} />
      <P d="M134 58c16-10 36-4 38 14 0 8-3 12-7 14l-33-7z" f={RED} />
      <P d="M131 85l34 7c-4 20-16 36-32 48-5-18-6-36-2-55z" f={RED} />
      <P d="M88 85l20-5M137 80l22 5" s="#fff" w={2.4} />
      <Tube d="M106 92C104 64 112 44 150 40M128 45C118 40 108 36 98 34" c={BLUE} w={9} />
      <Arrow x1={86} y1={18} x2={86} y2={40} c="#fff" w={1.4} h={4} />
      <Arrow x1={68} y1={142} x2={68} y2={120} c="#fff" w={1.4} h={4} />
    </>
  ),
  "plant-cell": (
    <>
      <path d="M58 14H182q18 0 18 18v96q0 18-18 18H58q-18 0-18-18V32q0-18 18-18z" fill={GREEN} fillOpacity={0.55} stroke={DEEP} strokeWidth={2.4} />
      <path d="M62 20H178q16 0 16 16v88q0 16-16 16H62q-16 0-16-16V36q0-16 16-16z" fill={LIME} fillOpacity={0.55} stroke="var(--ink2)" strokeWidth={1.1} />
      <path d="M100 60c18-14 50-10 58 14 8 26-4 48-30 50-24 2-40-10-42-30-1-14 4-26 14-34z" fill={SKY} fillOpacity={0.6} stroke="var(--ink2)" strokeWidth={1.2} />
      <C x={170} y={48} r={17} f={VIOLET} o={0.55} w={1.4} /><C x={174} y={50} r={6} f={VIOLET} w={0.8} />
      {[[70, 40, -12], [106, 36, 8], [64, 108, 70], [104, 132, 4], [140, 134, -8]].map(([x, y, r], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${r})`}><E x={0} y={0} rx={12} ry={6.5} f={DEEP} /><path d="M-6-2v4M-2-3v6M2-3v6M6-2v4" stroke={LIME} strokeWidth={1.4} /></g>
      ))}
      <Mito x={74} y={128} r={-14} /><Golgi x={174} y={124} />
      <P d="M176 72c10 0 12 6 4 8s-6 7 4 8 8 7 0 8" s={VIOLET} w={2} />
    </>
  ),
  "animal-cell": (
    <>
      <path d="M118 16c34-6 74 8 80 44 6 38-14 74-58 84-40 8-82-6-90-46C42 54 78 22 118 16z" fill={PINK} fillOpacity={0.5} stroke="var(--ink2)" strokeWidth={2} />
      <C x={126} y={74} r={25} f={VIOLET} o={0.45} w={1.5} /><C x={122} y={78} r={9} f={VIOLET} w={0.8} />
      <P d="M152 60c10 4 12 10 6 16M156 80c12 0 14 8 4 11s-6 10 6 10M150 96c8 2 10 8 4 13" s={VIOLET} w={2.4} />
      <Mito x={86} y={46} r={-24} /><Mito x={100} y={124} r={14} /><Mito x={176} y={74} r={80} />
      <Golgi x={148} y={124} />
      {[[74, 122, 7], [62, 84, 6], [146, 34, 5.5]].map(([x, y, r], k) => <C key={k} x={x} y={y} r={r} f={GREEN} o={0.8} />)}
      {[[168, 46], [174, 52], [164, 54], [176, 44], [70, 66], [76, 70], [118, 110], [112, 106], [124, 108], [94, 78], [92, 88]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={1.7} fill="var(--ink2)" />)}
    </>
  ),
  eye: (
    <>
      <Tube d="M178 98C190 100 200 100 214 106" c={SAND} w={14} />
      <C x={130} y={80} r={56} f="#f4efe6" w={2.4} />
      <C x={130} y={80} r={50} f={PINK} o={0.9} w={1} />
      <C x={130} y={80} r={46} f={GLASS} o={0.75} w={0.8} />
      <path d="M86 48C60 56 56 72 56 80s4 24 30 32c-6-10-9-20-9-32s3-22 9-32z" fill={GLASS} fillOpacity={0.75} stroke="var(--ink2)" strokeWidth={1.8} />
      <path d="M84 50l-7 22" stroke="#7a5230" strokeWidth={5} strokeLinecap="round" /><path d="M84 110l-7-22" stroke="#7a5230" strokeWidth={5} strokeLinecap="round" />
      <E x={92} y={80} rx={9} ry={20} f="#fff" o={0.85} w={1.5} />
      <P d="M92 60l3-13M92 100l3 13" s={ROSE} w={4} />
      <path d="M154 42a46 46 0 0 1 20 48" fill="none" stroke={RED} strokeWidth={3} strokeLinecap="round" /><path d="M172 98a46 46 0 0 1-22 24" fill="none" stroke={RED} strokeWidth={3} strokeLinecap="round" />
      <P d="M18 62L57 76M18 98L57 84" s={SUN} w={1.4} dash="4 3" />
    </>
  ),
  digestive: (
    <>
      <path d="M96 8c-14 2-18 14-14 22l-6 6 8 3c2 8 10 9 18 8l2 12C84 62 70 70 66 92l2 60h104l2-60c-4-22-18-30-38-33l-2-14c12-6 14-22 6-32C132 4 110 4 96 8z" fill={PINK} fillOpacity={0.28} stroke="var(--ink2)" strokeWidth={1.1} />
      <path d="M86 24c8-2 18-2 24 2-6 6-16 6-23 4z" fill={RED} fillOpacity={0.9} stroke="var(--ink2)" strokeWidth={1} />
      <Tube d="M110 26c8 4 9 10 9 20v18" c={ROSE} w={5} />
      <path d="M118 62c16-4 32-4 34 8 2 14-10 22-24 20-4 0-6 4-6 8h-7c0-8 2-14 8-16-4-4-6-12-5-20z" fill={ROSE} stroke="var(--ink2)" strokeWidth={1.3} />
      <path d="M78 74c2-12 20-14 38-12-2 10-12 20-32 22-5 0-7-4-6-10z" fill="#9c4a3c" stroke="var(--ink2)" strokeWidth={1.2} />
      <path d="M100 78c5 0 6 9 2 11s-7-9-2-11z" fill={GREEN} stroke="var(--ink2)" strokeWidth={1} />
      <path d="M120 92c8-4 18-4 24-1-6 5-16 6-23 5z" fill={SUN} stroke="var(--ink2)" strokeWidth={1} />
      <Tube d="M92 136V104q0-6 6-6h44q7 0 7 7v24q0 6-6 6h-16q-6 0-7 6v8" c="#c9826f" w={9} />
      <Tube d="M102 108h34q4 0 4 4t-4 4h-32q-4 0-4 4t4 4h34" c={PINK} w={5} />
    </>
  ),
  lungs: (
    <>
      <path d="M114 1c-16 0-25 9-24 19l-7 8 8 3c0 8 6 11 17 10v18h24V42c9-5 13-13 12-22C143 8 130 1 114 1z" fill={PINK} fillOpacity={0.35} stroke="var(--ink2)" strokeWidth={1.1} />
      <Tube d="M92 25c10-9 27-7 28 9v3" c={ROSE} w={5} />
      <path d="M96 58c-22 0-38 26-40 52-1 16 6 22 20 18s28-6 30-20c1-16 4-50-10-50z" fill={PINK} fillOpacity={0.85} stroke="var(--ink2)" strokeWidth={1.5} />
      <path d="M144 58c22 0 38 26 40 52 1 16-6 22-20 18s-28-6-30-20c-1-16-4-50 10-50z" fill={PINK} fillOpacity={0.85} stroke="var(--ink2)" strokeWidth={1.5} />
      <Tube d="M120 34V68" c={SKY} w={8} />
      <path d="M114 42h12M114 48h12M114 54h12M114 60h12" stroke="var(--ink2)" strokeWidth={1} />
      <Tube d="M120 66L98 80M120 66L142 80" c={SKY} w={6} />
      <P d="M98 80L82 92M98 80l-4 24M82 92l-10 6M82 92l-2 16M94 104l-8 12M94 104l4 12M142 80l16 12M142 80l4 24M158 92l10 6M158 92l2 16M146 104l8 12M146 104l-4 12" s={WATER} w={2.4} />
      {[[158, 112], [163, 109], [163, 116], [168, 113], [72, 100], [68, 97], [86, 118], [98, 118]].map(([x, y], k) => <C key={k} x={x} y={y} r={3.2} f={RED} o={0.8} w={0.8} />)}
      <path d="M50 146c20-18 50-14 70-6 20-8 50-12 70 6" fill="none" stroke={ROSE} strokeWidth={5} strokeLinecap="round" />
    </>
  ),
  neuron: (
    <>
      <P d="M54 80L32 52M32 52L20 48M32 52l0-14M54 80L28 82M28 82l-14-6M28 82l-13 8M54 80L34 108M34 108l-14 2M34 108l0 14M54 80l4-32M58 48l-8-12M58 48l10-10M54 80l8 32M62 112l-8 12M62 112l10 10" s={VIOLET} w={4} />
      <path d="M36 66c10-8 30-8 38 4 6 4 14 5 26 6v9c-12 0-20 2-26 8-10 10-30 8-38-2-6-8-6-18 0-25z" fill={VIOLET} fillOpacity={0.75} stroke="var(--ink2)" strokeWidth={1.3} />
      <C x={54} y={78} r={8} f="#fff" o={0.85} />
      <Tube d="M98 80H196" c={SUN} w={4} />
      {[108, 128, 148, 168].map((x) => <rect key={x} x={x} y={72.5} width={16} height={15} rx={6} fill={SKY} stroke="var(--ink2)" strokeWidth={1.2} />)}
      <P d="M194 80l14-18M208 62l12-4M208 62l2-12M194 80l20 0M214 80l12-6M214 80l12 6M194 80l14 20M208 100l12 2M208 100l0 12" s={SUN} w={2.6} />
      {[[221, 57], [210, 49], [227, 73], [227, 87], [221, 102], [208, 113]].map(([x, y], k) => <C key={k} x={x} y={y} r={2.8} f={SUN} w={0.8} />)}
      <Arrow x1={116} y1={104} x2={176} y2={104} />
    </>
  ),
  flower: (
    <>
      <Tube d="M120 112V156" c={GREEN} w={6} />
      <path d="M112 106C70 108 34 84 40 44c24 0 60 18 76 50z" fill="#e98bb0" fillOpacity={0.85} stroke="var(--ink2)" strokeWidth={1.4} />
      <path d="M128 106c42 2 78-22 72-62-24 0-60 18-76 50z" fill="#e98bb0" fillOpacity={0.85} stroke="var(--ink2)" strokeWidth={1.4} />
      <path d="M114 112c-20 2-38-4-44-12 14-2 34 0 46 8zM126 112c20 2 38-4 44-12-14-2-34 0-46 8z" fill={DEEP} stroke="var(--ink2)" strokeWidth={1.1} />
      <P d="M112 104C104 84 100 66 95 48M128 104c8-20 12-38 17-56M108 104c-12-14-20-26-26-36M132 104c12-14 20-26 26-36" s={LIME} w={2} />
      {[[95, 45, -14], [145, 45, 14], [80, 65, -30], [160, 65, 30]].map(([x, y, r], k) => <E key={k} x={x} y={y} rx={4} ry={7} f={SUN} rot={r} />)}
      <path d="M120 74c-12 6-16 22-8 34h16c8-12 4-28-8-34z" fill={GREEN} stroke="var(--ink2)" strokeWidth={1.4} />
      <P d="M120 76V38" s={GREEN} w={4} /><E x={120} y={35} rx={7} ry={4} f={LIME} />
      {[[117, 88], [123, 88], [117, 96], [123, 96], [120, 103]].map(([x, y], k) => <C key={k} x={x} y={y} r={2.4} f="#fff" w={0.8} />)}
      <E x={120} y={112} rx={11} ry={5} f={DEEP} />
    </>
  ),
  photosynthesis: (
    <>
      <C x={34} y={24} r={13} f={SUN} s="none" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180; return <P key={a} d={`M${34 + 17 * Math.cos(r)},${24 + 17 * Math.sin(r)}L${34 + 22 * Math.cos(r)},${24 + 22 * Math.sin(r)}`} s={SUN} w={2.2} />; })}
      <path d="M92 118C80 74 118 38 188 36c4 52-30 92-90 88" fill={GREEN} fillOpacity={0.85} stroke="var(--ink2)" strokeWidth={1.5} />
      <P d="M94 124C116 92 146 64 186 38M112 102l2-24M112 102l24 2M132 82l2-20M132 82l24 2M152 65l0-14M152 65l18 1" s={DEEP} w={1.6} />
      <Tube d="M96 120C90 132 90 144 90 158" c={DEEP} w={5} />
      <Arrow x1={54} y1={34} x2={96} y2={62} c={SUN} w={2.4} /><Arrow x1={48} y1={44} x2={86} y2={76} c={SUN} w={2.4} />
      <Arrow x1={42} y1={84} x2={82} y2={96} c={STONE} w={2.4} />
      <Arrow x1={110} y1={156} x2={110} y2={128} c={WATER} w={2.4} />
      <Arrow x1={184} y1={64} x2={212} y2={50} c={SKY} w={2.4} />
      <Arrow x1={140} y1={100} x2={160} y2={122} c="#b8762b" w={2.4} />
    </>
  ),
  "plant-parts": (
    <>
      <rect x={40} y={112} width={160} height={46} rx={4} fill={EARTH} fillOpacity={0.45} />
      <P d="M40 112H200" w={1.4} s={EARTH} />
      <Tube d="M120 114V34" c={GREEN} w={5} />
      <P d="M120 112c0 14-2 26-2 42M119 122c-10 6-18 10-24 20M119 126c10 6 16 10 24 20M118 138c-6 4-8 8-10 14M119 138c6 4 8 8 10 14" s={SAND} w={2.6} />
      <path d="M120 88C100 88 78 78 66 56c24-2 46 8 54 28z" fill={GREEN} stroke="var(--ink2)" strokeWidth={1.3} /><P d="M118 86C104 76 88 64 72 58" s={DEEP} w={1.1} />
      <path d="M120 104c18 0 38-6 50-22-22-4-42 2-50 18z" fill={GREEN} stroke="var(--ink2)" strokeWidth={1.3} /><P d="M122 102c14-8 28-14 44-18" s={DEEP} w={1.1} />
      <P d="M120 66c10-2 20-10 30-20" s={GREEN} w={2.4} /><path d="M150 48c-3-7 1-13 6-15 3 6 2 13-6 15z" fill="#e98bb0" stroke="var(--ink2)" strokeWidth={1.1} />
      <P d="M120 76c12-1 20-1 27-1" s={GREEN} w={2.2} /><C x={149} y={79} r={7} f={RED} />
      {[0, 60, 120, 180, 240, 300].map((a) => <E key={a} x={120 + 9 * Math.cos((a * Math.PI) / 180)} y={24 + 9 * Math.sin((a * Math.PI) / 180)} rx={7} ry={4.6} f="#e98bb0" rot={a} />)}
      <C x={120} y={24} r={5} f={SUN} />
    </>
  ),
  urinary: (
    <>
      <Tube d="M114 8V104" c={BLUE} w={8} /><Tube d="M126 8V104" c={RED} w={8} />
      <Tube d="M126 50H94" c={RED} w={4} /><Tube d="M126 50H148" c={RED} w={4} /><Tube d="M114 58H94M114 58H148" c={BLUE} w={4} />
      <path d="M90 30c-20-4-32 10-30 28s16 26 28 20c8-6 0-12 0-22 0-12 10-20 2-26z" fill="#a8493d" stroke="var(--ink2)" strokeWidth={1.5} />
      <path d="M150 30c20-4 32 10 30 28s-16 26-28 20c-8-6 0-12 0-22 0-12-10-20-2-26z" fill="#a8493d" stroke="var(--ink2)" strokeWidth={1.5} />
      <Tube d="M90 66C94 86 98 100 110 114M150 66c-4 20-8 34-20 48" c={SAND} w={3.4} />
      <path d="M100 114c12-6 28-6 40 0 4 16-8 26-20 26s-24-10-20-26z" fill={SUN} fillOpacity={0.85} stroke="var(--ink2)" strokeWidth={1.5} />
      <Tube d="M120 139V156" c={SAND} w={4} />
    </>
  ),
  dna: (
    <>
      {Array.from({ length: 24 }, (_, k) => {
        const x = 26 + k * 8.2; const t = ((x - 20) / 200) * Math.PI * 4; const y = 34 * Math.sin(t);
        if (Math.abs(y) < 7) return null;
        const c = k % 4 < 2 ? [RED, SKY] : [SUN, GREEN];
        return <g key={k} strokeWidth={3.2} strokeLinecap="butt"><path d={`M${x},${80 - y}V80`} stroke={c[0]} /><path d={`M${x},80V${80 + y}`} stroke={c[1]} /></g>;
      })}
      {[1, -1].map((s) => (
        <path key={s} d={"M" + Array.from({ length: 101 }, (_, k) => `${20 + k * 2},${(80 - s * 34 * Math.sin((k / 100) * Math.PI * 4)).toFixed(1)}`).join("L")} fill="none" stroke={s === 1 ? VIOLET : "#5f4a94"} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </>
  ),

  circuit: (
    <>
      <P d="M62 30H178V128H62V30" w={1.7} />
      <rect x={82} y={27} width={28} height={6} fill="var(--bg-solid)" /><P d="M80 30l3-7 5 14 5-14 5 14 5-14 5 14 3-7" w={1.7} />
      <P d="M74 30V60H118V30" w={1.4} /><Meter x={96} y={60} t="V" />
      <Bulb x={148} y={30} r={9} />
      <rect x={56} y={66} width={12} height={24} fill="var(--bg-solid)" /><P d="M62 90L74 70" w={2} /><circle cx={62} cy={90} r={2.4} fill="var(--ink2)" /><circle cx={62} cy={66} r={2.4} fill="var(--ink2)" />
      <Meter x={178} y={78} t="A" />
      <g transform="translate(240 0) scale(-1 1)"><Cell x={120} y={128} /></g><T x={108} y={148} size={9}>−</T><T x={132} y={148} size={9}>+</T>
      <Arrow x1={156} y1={122} x2={172} y2={122} c={RED} /><Arrow x1={172} y1={112} x2={172} y2={98} c={RED} />
    </>
  ),
  "series-parallel": (
    <>
      <P d="M20 34H100V118H20V34" w={1.7} /><Bulb x={44} y={34} /><Bulb x={78} y={34} /><Cell x={60} y={118} />
      <P d="M140 34H220V118H140V34M140 72H220" w={1.7} /><Bulb x={180} y={34} /><Bulb x={180} y={72} /><Cell x={180} y={118} />
      <T x={60} y={150} size={10}>Series</T><T x={180} y={150} size={10}>Parallel</T>
      {[[140, 72], [220, 72]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={2.6} fill="var(--ink2)" />)}
    </>
  ),
  magnet: (
    <>
      {[[22, 30], [40, 52], [60, 74]].map(([h, w], k) => (
        <g key={k}>
          <P d={`M72 ${70 - k * 2}C${72 - w * 0.6} ${70 - h * 1.5} ${168 + w * 0.6} ${70 - h * 1.5} 168 ${70 - k * 2}`} s="var(--acc)" w={1.4} />
          <P d={`M72 ${90 + k * 2}C${72 - w * 0.6} ${90 + h * 1.5} ${168 + w * 0.6} ${90 + h * 1.5} 168 ${90 + k * 2}`} s="var(--acc)" w={1.4} />
          <P d={`M117 ${(70 - k * 2) - h * 1.125 - 3.4}l5 3.4-5 3.4M117 ${(90 + k * 2) + h * 1.125 - 3.4}l5 3.4-5 3.4`} s="var(--acc)" w={1.4} />
        </g>
      ))}
      <P d="M68 80H16M172 80h52" s="var(--acc)" w={1.4} /><P d="M44 76.6l-5 3.4 5 3.4M200 76.6l-5 3.4 5 3.4" s="var(--acc)" w={1.4} />
      <path d="M68 66H120V94H68z" fill={RED} stroke="var(--ink2)" strokeWidth={1.4} /><path d="M120 66h52V94h-52z" fill={BLUE} stroke="var(--ink2)" strokeWidth={1.4} />
      <T x={98} y={86} size={17} c="#fff" b={700}>N</T><T x={142} y={86} size={17} c="#fff" b={700}>S</T>
    </>
  ),
  "convex-lens": (
    <>
      <P d="M8 80H232" w={1} dash="5 3" />
      <path d="M120 18c13 18 13 106 0 124-13-18-13-106 0-124z" fill={GLASS} fillOpacity={0.6} stroke="var(--ink2)" strokeWidth={1.4} />
      <P d="M30 52H120L204 113.9" s={RED} w={1.5} /><P d="M30 52L204 106.1" s={SUN} w={1.5} />
      <Arrow x1={30} y1={80} x2={30} y2={52} c="var(--ink)" w={2.6} />
      <Arrow x1={185.8} y1={80} x2={185.8} y2={100.5} c="var(--ink)" w={2.6} />
      {[[82, "F₁"], [158, "F₂"], [44, "2F₁"], [196, "2F₂"]].map(([x, t]) => <g key={String(t)}><circle cx={Number(x)} cy={80} r={2} fill="var(--ink2)" /><T x={Number(x)} y={Number(x) === 196 ? 73 : 92} size={8}>{t}</T></g>)}
      <circle cx={120} cy={80} r={2} fill="var(--ink2)" /><T x={127} y={92} size={8}>O</T>
    </>
  ),
  "concave-mirror": (
    <>
      <P d="M8 80H200" w={1} dash="5 3" />
      <P d="M178 22a114 114 0 0 1 0 116" w={2.6} />
      {Array.from({ length: 11 }, (_, k) => { const a = ((-28 + k * 5.6) * Math.PI) / 180; const x = 78 + 114 * Math.cos(a), y = 80 + 114 * Math.sin(a); return <P key={k} d={`M${x},${y}l5-4`} w={1} />; })}
      <P d="M32 52H188.5L84 106.7" s={RED} w={1.5} />
      <P d="M32 52L190.6 95.1H70" s={SUN} w={1.5} />
      <Arrow x1={32} y1={80} x2={32} y2={52} c="var(--ink)" w={2.6} /><Arrow x1={104.5} y1={80} x2={104.5} y2={95.5} c="var(--ink)" w={2.6} />
      {[[78, "C"], [135, "F"], [192, "P"]].map(([x, t]) => <g key={String(t)}><circle cx={Number(x)} cy={80} r={2} fill="var(--ink2)" /><T x={Number(x) - (t === "P" ? -7 : 0)} y={t === "P" ? 90 : 73} size={8}>{t}</T></g>)}
    </>
  ),
  prism: (
    <>
      <path d="M112 26L160 122H64z" fill={GLASS} fillOpacity={0.45} stroke="var(--ink2)" strokeWidth={1.8} strokeLinejoin="round" />
      <P d="M8 98L87 77" s="var(--ink)" w={3} /><P d="M87 77L137 78" s="var(--ink)" w={1} />
      {["#d93a36", "#ee8a2c", "#e9c62e", "#4fa552", "#3f83c9", "#4a55b0", "#7d4cad"].map((c, k) => (
        <path key={c} d={`M87 77L${134 + k * 1.6} ${73 + k * 3}L212 ${68 + k * 8.4}`} fill="none" stroke={c} strokeWidth={3.4} strokeLinejoin="round" />
      ))}
      <rect x={212} y={56} width={4} height={74} fill={STONE} />
    </>
  ),
  wave: (
    <>
      <P d="M14 80H226" w={1} dash="5 3" />
      <path d={"M" + Array.from({ length: 101 }, (_, k) => `${(20 + k * 2).toFixed(1)},${(80 - 40 * Math.sin((k / 100) * Math.PI * 4.44)).toFixed(1)}`).join("L")} fill="none" stroke="var(--acc)" strokeWidth={3} strokeLinecap="round" />
      <Arrow x1={132.6} y1={78} x2={132.6} y2={43} c={RED} /><Arrow x1={132.6} y1={43} x2={132.6} y2={78} c={RED} />
      <P d="M42.5 36V20M132.6 36V20" w={1} dash="3 2" /><Arrow x1={44.5} y1={24} x2={130.6} y2={24} c="var(--ink2)" w={1.4} /><Arrow x1={130.6} y1={24} x2={44.5} y2={24} c="var(--ink2)" w={1.4} />
    </>
  ),
  forces: (
    <>
      <path d="M20 108H220V122H20z" fill={SAND} fillOpacity={0.6} /><P d="M20 108H220" w={2} />
      {Array.from({ length: 14 }, (_, k) => <P key={k} d={`M${32 + k * 14},110l-7 9`} w={0.9} />)}
      <rect x={82} y={58} width={76} height={50} rx={3} fill={EARTH} fillOpacity={0.75} stroke="var(--ink2)" strokeWidth={1.6} />
      <circle cx={120} cy={83} r={2.6} fill="var(--ink)" />
      <Arrow x1={120} y1={58} x2={120} y2={20} c={DEEP} w={3.2} h={8} /><Arrow x1={120} y1={83} x2={120} y2={150} c={VIOLET} w={3.2} h={8} />
      <Arrow x1={158} y1={76} x2={206} y2={76} c={RED} w={3.2} h={8} /><Arrow x1={82} y1={99} x2={42} y2={99} c={BLUE} w={3.2} h={8} />
    </>
  ),
  lever: (
    <>
      <path d="M100 88l16 30H84z" fill={STONE} stroke="var(--ink2)" strokeWidth={1.6} strokeLinejoin="round" /><P d="M30 118H214" w={1.6} />
      <rect x={24} y={80} width={192} height={7} rx={3} fill={SAND} stroke="var(--ink2)" strokeWidth={1.4} />
      <rect x={30} y={50} width={32} height={30} rx={2} fill={EARTH} stroke="var(--ink2)" strokeWidth={1.4} />
      <Arrow x1={204} y1={34} x2={204} y2={76} c={RED} w={3.2} h={8} />
      <P d="M46 122v10M100 122v10M204 122v10" w={1} /><Arrow x1={48} y1={128} x2={98} y2={128} c="var(--ink2)" w={1.3} h={4} /><Arrow x1={98} y1={128} x2={48} y2={128} c="var(--ink2)" w={1.3} h={4} />
      <Arrow x1={102} y1={128} x2={202} y2={128} c="var(--ink2)" w={1.3} h={4} /><Arrow x1={202} y1={128} x2={102} y2={128} c="var(--ink2)" w={1.3} h={4} />
    </>
  ),

  atom: (
    <>
      <C x={120} y={80} r={66} w={1.2} /><C x={120} y={80} r={38} w={1.2} />
      {[[116, 74, RED], [125, 74, STONE], [112, 82, STONE], [120, 80, RED], [128, 82, STONE], [115, 89, RED], [124, 89, STONE], [120, 70, STONE], [128, 75, RED], [111, 76, RED], [131, 88, STONE], [119, 86, RED]].map(([x, y, c], k) => <C key={k} x={Number(x)} y={Number(y)} r={5} f={String(c)} w={0.8} />)}
      {[[120, 42], [120, 118], [120, 14], [120, 146], [54, 80], [186, 80]].map(([x, y], k) => <g key={k}><C x={x} y={y} r={5} f={BLUE} w={0.9} /><P d={`M${x - 2.4},${y}h4.8`} s="#fff" w={1.4} /></g>)}
    </>
  ),
  "states-of-matter": (
    <>
      {[8, 88, 168].map((x) => <path key={x} d={`M${x} 40V128q0 6 6 6h52q6 0 6-6V40`} fill="none" stroke="var(--ink2)" strokeWidth={2} strokeLinecap="round" />)}
      {particles(30, 15, 83, 9.8, 9.6, 6, 4.6, BLUE)}
      <path d="M89.5 88H150.5V128q0 4.5-4.5 4.5H94q-4.5 0-4.5-4.5z" fill={SKY} fillOpacity={0.35} />
      {[[96, 126], [107, 124], [117, 127], [128, 125], [139, 127], [146, 118], [99, 115], [112, 114], [124, 115], [135, 114], [95, 104], [106, 103], [119, 104], [131, 103], [143, 105], [101, 94], [114, 93], [127, 94], [140, 94]].map(([x, y], k) => <C key={k} x={x} y={y} r={4.6} f={BLUE} w={0.8} />)}
      {[[180, 118], [216, 124], [198, 96], [220, 78], [178, 70], [200, 52], [222, 48]].map(([x, y], k) => <g key={k}><C x={x} y={y} r={4.6} f={BLUE} w={0.8} /><P d={`M${x + (k % 2 ? -7 : 7)},${y - 5}l${k % 2 ? -5 : 5}-4`} w={1} /></g>)}
      <T x={40} y={31} size={10}>Solid</T><T x={120} y={31} size={10}>Liquid</T><T x={200} y={31} size={10}>Gas</T>
    </>
  ),
  distillation: (
    <>
      <path d="M62 34V60a30 28 0 1 0 16 0V34z" fill={GLASS} fillOpacity={0.35} stroke="var(--ink2)" strokeWidth={1.6} />
      <path d="M42 90a29 27 0 0 0 56 0z" fill={WATER} fillOpacity={0.6} />
      {[[62, 98], [72, 94], [80, 100]].map(([x, y], k) => <C key={k} x={x} y={y} r={2.2} s="#fff" w={1} />)}
      <Tube d="M78 46L192 104" c={GLASS} w={4} />
      <path d="M104 44L174 80 166 97 96 61z" fill={SKY} fillOpacity={0.45} stroke="var(--ink2)" strokeWidth={1.5} strokeLinejoin="round" />
      <Tube d="M118 51V36M158 93V108" c={WATER} w={4} /><Arrow x1={158} y1={126} x2={158} y2={112} c={WATER} /><Arrow x1={118} y1={33} x2={118} y2={19} c={RED} />
      <P d="M70 12V60" s={RED} w={2.6} /><C x={70} y={60} r={3} f={RED} w={0.8} /><rect x={63} y={30} width={14} height={7} rx={1.5} fill={EARTH} stroke="var(--ink2)" strokeWidth={1} />
      <path d="M192 104l3 12-14 30q-2 6 4 6h26q6 0 4-6l-13-30v-12z" fill={GLASS} fillOpacity={0.35} stroke="var(--ink2)" strokeWidth={1.5} strokeLinejoin="round" /><path d="M186 134h25l6 14q1 3-3 3h-31q-4 0-3-3z" fill={WATER} fillOpacity={0.6} />
      <path d="M70 116c7 7 7 14 0 18-7-4-7-11 0-18z" fill={SUN} stroke={RED} strokeWidth={1.2} /><path d="M66 134h8v14h12v6H54v-6h12z" fill={STONE} stroke="var(--ink2)" strokeWidth={1.2} />
      <P d="M44 114H96" w={1.6} />
    </>
  ),
  electrolysis: (
    <>
      <path d="M58 60V138q0 10 10 10H172q10 0 10-10V60" fill="none" stroke="var(--ink2)" strokeWidth={2.2} strokeLinecap="round" />
      <path d="M59.2 74H180.8V138q0 8.8-8.8 8.8H68q-8.8 0-8.8-8.8z" fill={WATER} fillOpacity={0.4} />
      <P d="M94 60V22H108M132 22H146V60" w={1.7} /><rect x={108} y={12} width={24} height={20} rx={3} fill={STONE} fillOpacity={0.5} stroke="var(--ink2)" strokeWidth={1.4} /><T x={114} y={26} size={11}>+</T><T x={126} y={26} size={11}>−</T>
      <rect x={90} y={58} width={8} height={66} rx={1.5} fill={RED} stroke="var(--ink2)" strokeWidth={1.2} /><rect x={142} y={58} width={8} height={66} rx={1.5} fill={BLUE} stroke="var(--ink2)" strokeWidth={1.2} />
      {[[83, 112], [82, 98], [84, 84], [157, 114], [158, 104], [156, 94], [158, 84], [162, 98], [162, 110]].map(([x, y], k) => <C key={k} x={x} y={y} r={2.8} f="#fff" o={0.7} w={0.9} />)}
      <C x={122} y={98} r={6} f={BLUE} o={0.85} w={0.9} /><T x={122} y={101.4} size={9} c="#fff">−</T><Arrow x1={114} y1={98} x2={102} y2={98} c="var(--ink2)" w={1.4} h={4} />
      <C x={118} y={112} r={6} f={RED} o={0.85} w={0.9} /><T x={118} y={115.4} size={9} c="#fff">+</T><Arrow x1={126} y1={112} x2={138} y2={112} c="var(--ink2)" w={1.4} h={4} />
    </>
  ),

  "water-cycle": (
    <>
      <rect x={6} y={6} width={228} height={148} rx={8} fill={SKY} fillOpacity={0.22} />
      <path d="M6 112H92c8 0 10 6 16 8 8 2 12-8 30-22l34-44 16 16 14-12 32 40v48q0 8-8 8H14q-8 0-8-8z" fill={GREEN} fillOpacity={0.75} />
      <path d="M160 70l12-16 9 9-4 5-6-3-5 6zM196 63l6-5 9 11-6-2-3 3z" fill="#fff" />
      <path d="M6 114H88c10 0 10 10 24 12 18 4 40 0 58-8 6 6 0 14-14 18-30 8-70 6-90 14-16 6-60 4-60 4z" fill={WATER} fillOpacity={0.95} />
      <path d="M100 153c26-10 80-8 134-14v7q0 8-8 8H100z" fill={EARTH} fillOpacity={0.75} /><P d="M150 149q12-3 24-1t24-2 24-1" s={WATER} w={2} dash="6 4" />
      <C x={28} y={26} r={11} f={SUN} s="none" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180; return <P key={a} d={`M${28 + 14 * Math.cos(r)},${26 + 14 * Math.sin(r)}L${28 + 18 * Math.cos(r)},${26 + 18 * Math.sin(r)}`} s={SUN} w={2} />; })}
      {[[74, 40, 1], [152, 34, 1.15]].map(([x, y, s], k) => <path key={k} transform={`translate(${x} ${y}) scale(${s})`} d="M0 14c-8 0-9-11 0-12 1-9 15-11 18-3 8-4 16 3 13 9 6 2 4 9-2 9H0z" fill={k ? "#aeb9c6" : "#fff"} stroke="var(--ink2)" strokeWidth={0.8} />)}
      <P d="M160 58l-3 8M170 58l-3 8M180 58l-3 8M164 70l-3 8M174 70l-3 8" s={WATER} w={2} />
      <Arrow x1={40} y1={108} x2={40} y2={76} c={RED} w={2} /><Arrow x1={52} y1={108} x2={52} y2={76} c={RED} w={2} /><Arrow x1={64} y1={108} x2={64} y2={76} c={RED} w={2} />
      <path d="M126 116v-8M118 108h16l-8-14zM121 100h10l-5-9z" fill={DEEP} stroke={DEEP} strokeWidth={2} strokeLinejoin="round" /><Arrow x1={122} y1={86} x2={114} y2={62} c={RED} w={1.6} />
      <Arrow x1={112} y1={42} x2={142} y2={42} c="var(--ink2)" w={1.4} /><Arrow x1={186} y1={100} x2={170} y2={118} c={WATER} w={2} />
    </>
  ),
  "earth-layers": (
    <>
      <C x={120} y={80} r={66} f={WATER} o={0.9} w={1.6} />
      <path d="M76 40c10-10 24-8 30 0s-6 16-14 16-10 12-20 10c-6-8-4-18 4-26zM70 96c10-4 22 2 24 12s-6 20-12 18c-8-8-12-18-12-30z" fill={GREEN} />
      <path d="M120 80V14A66 66 0 0 1 177.2 113z" fill={EARTH} stroke="var(--ink2)" strokeWidth={1.2} />
      <path d="M120 80V20A60 60 0 0 1 172 110z" fill="#d9763b" /><path d="M120 80V42A38 38 0 0 1 152.9 99z" fill={SUN} /><path d="M120 80V62A18 18 0 0 1 135.6 89z" fill="#fff3c4" />
      <path d="M120 80V14M120 80L177.2 113" stroke="var(--ink2)" strokeWidth={1.2} />
    </>
  ),
  volcano: (
    <>
      <path d="M10 120H230V150q0 6-6 6H16q-6 0-6-6z" fill={EARTH} fillOpacity={0.55} />
      <path d="M104 46L30 120H210L136 46c-8 6-24 6-32 0z" fill={STONE} fillOpacity={0.85} stroke="var(--ink2)" strokeWidth={1.4} strokeLinejoin="round" />
      <path d="M98 60L54 118M94 76l-24 42M142 60l44 58M146 76l24 42" fill="none" stroke="#6b5a4b" strokeWidth={3} strokeLinecap="round" />
      <path d="M114 50h12v68h-12z" fill="#e8542f" /><path d="M84 138c0-14 20-22 36-22s36 8 36 22-20 16-36 16-36-2-36-16z" fill="#e8542f" stroke="var(--ink2)" strokeWidth={1.2} />
      <path d="M106 48c8 5 20 5 28 0 6 10 12 14 16 24-8-2-12-8-18-14-8 4-16 4-22 0-8 14-20 30-36 42 8-18 26-34 32-52z" fill="#f08a3c" />
      <path d="M104 40c-14 2-20-12-8-16-2-12 16-16 22-8 8-8 24-2 20 8 12 4 8 18-6 16-8 4-20 4-28 0z" fill="#a7a4a0" fillOpacity={0.9} stroke="var(--ink2)" strokeWidth={1} />
      {[[92, 44], [148, 42], [154, 30], [86, 32]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={2.4} fill="#e8542f" />)}
    </>
  ),
  "solar-system": (
    <>
      <path d="M0 26A64 64 0 0 1 0 134z" fill={SUN} /><path d="M0 34A52 52 0 0 1 0 126z" fill="#f7cf6b" />
      {[40, 57, 76, 94, 122, 160, 194, 220].map((x) => <path key={x} d={`M${x} 8Q${x + 8} 80 ${x} 152`} fill="none" stroke="var(--ink2)" strokeOpacity={0.3} strokeWidth={0.9} />)}
      {([[44, 3.2, STONE], [61, 5, "#dcae6a"], [80, 5.4, WATER], [98, 4, "#c55c3c"], [126, 15, "#d3a27a"], [164, 11.5, "#e2c48b"], [198, 8, "#9fd6d8"], [224, 7.6, "#4b6fc0"]] as const).map(([x, r, c]) => <C key={x} x={x} y={80} r={r} f={c} w={0.8} />)}
      <path d="M112 76h28M111.5 83h29M114 89h24" stroke="#a87650" strokeWidth={2} /><E x={164} y={80} rx={20} ry={4.4} s="#c9a86a" w={2.4} rot={-14} /><path d="M77 78c2-2 4 0 4 2M81 82c2 0 3 1 2 2" stroke={GREEN} strokeWidth={2} strokeLinecap="round" fill="none" />
    </>
  ),
  "globe-lines": (
    <>
      <C x={120} y={80} r={65} f={SKY} o={0.45} w={1.8} />
      <path d="M65 56H175A65 65 0 0 1 175 104H65A65 65 0 0 1 65 56z" transform="translate(0 0)" fill={SUN} fillOpacity={0.5} />
      <path d="M94 20.5a65 65 0 0 1 52 0zM94 139.5a65 65 0 0 0 52 0z" fill="#fff" fillOpacity={0.85} />
      <P d="M55 80H185" s={RED} w={2.4} /><P d="M59.6 56H180.4M59.6 104H180.4" s="var(--ink2)" w={1.4} dash="5 3" /><P d="M80 28H160M80 132H160" s="var(--ink2)" w={1.4} dash="5 3" />
      <E x={120} y={80} rx={26} ry={65} w={0.8} /><P d="M120 15V145" w={0.8} /><circle cx={120} cy={15} r={2.6} fill="var(--ink)" /><circle cx={120} cy={145} r={2.6} fill="var(--ink)" />
    </>
  ),
  soil: (
    <>
      <path d="M70 32H170V46H70z" fill="#4a3526" /><path d="M70 46H170V68H70z" fill="#75543a" /><path d="M70 68H170V96H70z" fill="#b07f52" /><path d="M70 96H170V126H70z" fill={SAND} /><path d="M70 126H170V156H70z" fill={STONE} />
      {[[84, 108, 7], [104, 114, 9], [128, 106, 7], [150, 114, 9], [92, 120, 5], [116, 102, 5], [140, 122, 5], [162, 103, 5]].map(([x, y, r], k) => <E key={k} x={x} y={y} rx={r} ry={r * 0.72} f="#9c958d" w={0.8} rot={k * 23} />)}
      <P d="M70 136l22 4 20-6 26 8 32-6M96 140l-4 16M138 142l6 14" w={1} />
      {[[82, 80], [98, 74], [118, 86], [140, 76], [158, 88], [108, 78], [90, 60], [152, 60], [126, 54]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={1.8} fill="#5d4330" />)}
      <P d="M120 32c0 12-2 20-1 34M119 44c-8 4-10 10-14 16M119 46c8 2 16 4 22 12M119 56c4 4 6 6 8 12" s="#e6d3b3" w={1.8} />
      <P d="M120 32V14M120 22c-8 0-12-6-14-12 8 0 13 4 14 12zM120 18c8 0 12-4 14-10-8 0-13 2-14 10z" s={DEEP} w={1.8} />
      {[78, 88, 98, 142, 152, 162].map((x) => <P key={x} d={`M${x} 32l-2-8M${x} 32l2-9`} s={DEEP} w={1.6} />)}
      <path d="M70 32H170V156H70z" fill="none" stroke="var(--ink2)" strokeWidth={1.6} />
    </>
  ),

  "right-triangle": (
    <>
      <path d="M46 132H186V30z" fill="var(--acc)" fillOpacity={0.12} stroke="var(--ink)" strokeWidth={2.4} strokeLinejoin="round" />
      <P d="M172 132v-14h14" w={1.6} /><path d="M78 132a32 32 0 0 0-6.4-19.2" fill="none" stroke="var(--acc)" strokeWidth={2} />
      <T x={64} y={127} size={11} c="var(--acc)">θ</T><T x={38} y={140} size={10}>A</T><T x={194} y={140} size={10}>B</T><T x={192} y={26} size={10}>C</T>
    </>
  ),
  circle: (
    <>
      <path d="M120 80L150 132A60 60 0 0 1 90 132z" fill="var(--acc2)" fillOpacity={0.3} />
      <C x={120} y={80} r={60} w={2.2} s="var(--ink)" />
      <P d="M60 80H180" s="var(--acc)" w={2} /><P d="M120 80L172 110" s={RED} w={2.4} /><P d="M81.4 34H158.6" s={VIOLET} w={2.2} />
      <P d="M120 80L150 132M120 80L90 132" w={1.2} /><path d="M158.6 34A60 60 0 0 1 180 80" fill="none" stroke={SUN} strokeWidth={4.4} strokeLinecap="round" />
      <P d="M80 140H214" s={GREEN} w={2.2} /><circle cx={120} cy={80} r={3} fill="var(--ink)" />
    </>
  ),
};
