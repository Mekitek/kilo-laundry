/**
 * A text that can change while the page is open. A browser that translates the page puts its own elements around every text. React can
 * neither change such a text nor take it away: it shows the old one, or the whole page breaks. So every new text gets a new element.
 * Where an element holds nothing but the text, a key on that element does the same.
 */
export const Live = ({ children }: { children: string }) => <span key={children}>{children}</span>
