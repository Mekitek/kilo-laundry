export type Step = { title: string; text: string; sign: 'knob' | 'chat' | 'bag' }
export const HOW_TO: Step[] = [
  { title: 'Pilih kilo', text: 'Putar kenop mesin sampai beratnya kira-kira pas. Tidak perlu tepat.', sign: 'knob' },
  { title: 'Kirim WhatsApp', text: 'Pesannya sudah tertulis. Pilih cabang, lalu tekan kirim.', sign: 'chat' },
  { title: 'Bawa ke cabang', text: 'Antar cucian di jam buka. Berat pastinya ditimbang di toko.', sign: 'bag' },
]
