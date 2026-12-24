import { canSound, playDrop, setSound, useSound } from '../sound/sound.ts'
import { Speaker } from './icons.tsx'

export function SoundButton() {
  const on = useSound()
  if (!canSound) return null
  return (
    <button type="button" data-suara aria-pressed={on} onClick={() => {
      setSound(!on)
      if (!on) playDrop('menu')
    }}><Speaker on={on} /><span>Suara</span></button>
  )
}
