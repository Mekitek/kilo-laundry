import { canSound, playDrop, soundState, toggleSound, useSound } from '../sound/sound.ts'
import { Speaker } from './icons.tsx'

export function SoundButton() {
  const on = useSound() !== 'off'
  if (!canSound) return null
  return (
    <button type="button" data-suara aria-pressed={on} onClick={() => {
      toggleSound()
      if (soundState() === 'on') playDrop('menu')
    }}><Speaker on={on} /><span>Suara</span></button>
  )
}
