export function Footer({ onSwitch, switchLabel }: { onSwitch?: () => void; switchLabel: string }) {
  return (
    <footer className="kaki">
      <div>
        <h2>Privasi</h2>
        <p>Halaman ini tidak memakai pelacak dan tidak mengirim data kamu ke mana pun. Lokasi hanya dihitung di perangkatmu. Pilihan tampilan, suara, dan kilomu hanya disimpan di browsermu. Pesan WhatsApp baru terkirim kalau kamu menekan kirim.</p>
      </div>
      <div>
        <h2>Kredit</h2>
        <p>Huruf: DT Getai Grotesk Display oleh Sylvester Tan, dari <a href="https://deathoftypography.com" target="_blank" rel="noopener">Death of Typography</a> (SIL Open Font License). 3D dan suara lautnya dibuat sendiri dengan Three.js, GSAP, dan Web Audio.</p>
      </div>
      <div>
        <h2>Tentang halaman ini</h2>
        <p>Karya peserta lomba VibeIT 2026, dibuat dengan bantuan Claude Code. <a href="https://github.com/Mekitek/kilo-laundry" target="_blank" rel="noopener">Kode sumber</a></p>
        {onSwitch && <button type="button" className="tombol t-garis" onClick={onSwitch}><span>{switchLabel}</span></button>}
      </div>
    </footer>
  )
}
