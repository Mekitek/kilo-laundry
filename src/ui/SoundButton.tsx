import { canSound, setSound, useSound, wasAsked } from '../sound/sound.ts'
import { Speaker } from './icons.tsx'

export function SoundButton() {
  const on = useSound()
  if (!canSound) return null
  return (
    <button type="button" className="tombol t-garis bundar" data-suara aria-pressed={on} data-ajak={!on && !wasAsked ? '' : undefined} onClick={() => void setSound(!on)}>
      <Speaker on={on} /><span>Suara</span>
    </button>
  )
}
