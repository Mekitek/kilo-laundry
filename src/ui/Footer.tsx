export function Footer({ onSwitch, switchLabel }: { onSwitch?: () => void; switchLabel: string }) {
  return (
    <footer className="relative z-10 bg-(--tinta) px-(--tepi) pt-10 pb-[calc(112px+env(safe-area-inset-bottom))] text-[15px] text-white min-[1000px]:pb-10">
      <div className="grid gap-x-12 gap-y-6 min-[1000px]:grid-cols-3">
        <div>
          <h2 className="text-[24px]!">Privasi</h2>
          <p className="mt-2">Halaman ini tidak memakai pelacak dan tidak menyimpan data kamu. Lokasi hanya dihitung di perangkatmu. Pilihan tampilan disimpan di browsermu. Pesan WhatsApp baru terkirim kalau kamu menekan kirim.</p>
        </div>
        <div>
          <h2 className="text-[24px]!">Kredit</h2>
          <p className="mt-2">Huruf: DT Getai Grotesk Display oleh Sylvester Tan dan DT Strait Sans, dari <a href="https://deathoftypography.com" target="_blank" rel="noopener">Death of Typography</a> (SIL Open Font License). 3D dibuat sendiri dengan Three.js dan GSAP.</p>
        </div>
        <div>
          <h2 className="text-[24px]!">Tentang halaman ini</h2>
          <p className="mt-2">Karya peserta lomba VibeIT 2026, dibuat dengan bantuan Claude Code. <a href="https://github.com/Mekitek/kilo-laundry" target="_blank" rel="noopener">Kode sumber</a></p>
          {onSwitch && <button type="button" className="tautan" onClick={onSwitch}>{switchLabel}</button>}
        </div>
      </div>
    </footer>
  )
}
