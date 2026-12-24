// Drawn for this page, solid like the headline font. No icon pack.
const Icon = ({ d, size = 24 }: { d: string; size?: number }) => (
  <svg className="ikon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d={d} /></svg>
)
export const Chat = () => <Icon d="M12.2 1.6a10.2 10.2 0 0 0-8.9 15.2L1.9 21.2c-.2.8.5 1.4 1.2 1.2l4.6-1.3A10.2 10.2 0 1 0 12.2 1.6Zm-3.6 4.9c.5-.2 1 0 1.2.5l.9 2.1c.2.4.1.8-.2 1.1l-.8 1c.9 1.8 2.2 3 4 3.8l.9-1c.3-.4.7-.5 1.1-.3l2.1 1c.4.2.6.6.5 1.1-.3 1.6-1.6 2.5-3.2 2.4-4.5-.4-8.2-4.2-8.5-8.5-.1-1.5.6-2.7 2-3.2Z" />
/** The three places of the menu: a price tag, steps, a pin on the map. */
export const Tag = () => <Icon d="M11.3 2.4H4.8a2.4 2.4 0 0 0-2.4 2.4v6.5c0 .7.3 1.3.7 1.8l7.9 7.9c1 1 2.6 1 3.5 0l6.5-6.5c1-1 1-2.6 0-3.5l-7.9-7.9c-.5-.4-1.1-.7-1.8-.7ZM7.7 10a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6Z" />
export const Steps = () => <Icon d="M4.3 3a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6Zm0 6.7a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6Zm0 6.7a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6ZM10.5 3.7h10a1.6 1.6 0 0 1 0 3.2h-10a1.6 1.6 0 0 1 0-3.2Zm0 6.7h10a1.6 1.6 0 0 1 0 3.2h-10a1.6 1.6 0 0 1 0-3.2Zm0 6.7h10a1.6 1.6 0 0 1 0 3.2h-10a1.6 1.6 0 0 1 0-3.2Z" />
export const Pin = () => <Icon d="M12 1.5a8.2 8.2 0 0 0-8.2 8.2c0 5.3 5 9.8 7.1 12.2.6.7 1.6.7 2.2 0 2.1-2.4 7.1-6.9 7.1-12.2A8.2 8.2 0 0 0 12 1.5Zm0 11.4a3.3 3.3 0 1 1 0-6.6 3.3 3.3 0 0 1 0 6.6Z" />
export const Minus = () => <Icon d="M3 9.6h18v4.8H3z" />
export const Plus = () => <Icon d="M9.6 3h4.8v6.6H21v4.8h-6.6V21H9.6v-6.6H3V9.6h6.6z" />
export const Instagram = () => (
  <svg className="ikon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3">
    <rect x="3.4" y="3.4" width="17.2" height="17.2" rx="5.4" /><circle cx="12" cy="12" r="3.6" /><circle cx="17" cy="7" r="1.5" fill="currentColor" stroke="none" />
  </svg>
)
/** Speaker: with two waves when it plays, crossed out when it is silent. */
export const Speaker = ({ on }: { on: boolean }) => (
  <svg className="ikon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
    <path d="M2 9.2c0-.7.5-1.2 1.2-1.2H6l4.3-4c.8-.7 1.9-.2 1.9.8v14.4c0 1-1.1 1.5-1.9.8L6 16H3.2C2.5 16 2 15.5 2 14.8Z" fill="currentColor" stroke="none" />
    {on ? <path d="M15.8 9.2c1 1.7 1 3.9 0 5.6M19.2 6.2c2.3 3.6 2.3 8 0 11.6" /> : <path d="M16.4 9.3l5 5.4M21.4 9.3l-5 5.4" />}
  </svg>
)

/** Pictures for the three steps, drawn from the 3D of the page: npm run signs */
export const SIGNS = { knob: 'kenop', chat: 'pesan', bag: 'keranjang' }
