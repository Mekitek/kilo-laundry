/** Loading sign: a washing machine door that fills with water. part = 0 to 1. */
export function Door({ part, open, onLight }: { part: number; open: boolean; onLight: () => void }) {
  return (
    <div className="pintu" data-buka={open}>
      <svg viewBox="0 0 200 200" width="172" height="172" aria-hidden="true">
        <defs><clipPath id="kaca"><circle cx="100" cy="100" r="66" /></clipPath></defs>
        <circle cx="100" cy="100" r="96" fill="#69d2db" />
        <circle cx="100" cy="100" r="84" fill="#fff1e4" />
        <circle cx="100" cy="100" r="66" fill="#0b3f74" />
        <g clipPath="url(#kaca)">
          <g className="pintu-air" style={{ transform: `translateY(${166 - part * 132}px)` }}>
            <path className="pintu-ombak" d="M-120 6q30-14 60 0t60 0 60 0 60 0 60 0 60 0 60 0V170H-120z" fill="#2c9fd6" />
            <g fill="#fff"><circle cx="58" cy="2" r="9" /><circle cx="74" cy="-1" r="6" /><circle cx="122" cy="2" r="8" /><circle cx="136" cy="3" r="5" /></g>
          </g>
        </g>
        <path d="M60 82a46 46 0 0 1 26-22" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity="0.75" />
        <rect x="172" y="82" width="16" height="36" rx="7" fill="#f6a79b" />
      </svg>
      <p role="status">Mesin diisi air, {Math.round(part * 100)}%</p>
      <button type="button" className="tombol tombol-kecil" onClick={onLight}>Pakai versi ringan</button>
    </div>
  )
}
