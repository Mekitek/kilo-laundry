declare global {
  /** Only in the version that is one single file (scripts/one-file.ts): every picture and model by its name, as a data address. */
  var berkas: Record<string, string> | undefined
}
/** Address of a file from public/. */
export const file = (name: string, base: string = import.meta.env.BASE_URL, inside = globalThis.berkas) => inside?.[name] ?? base + name

function unpack(address: string) {
  const text = atob(address.slice(address.indexOf(',') + 1)), bytes = new Uint8Array(text.length)
  for (let i = 0; i < bytes.length; i++) bytes[i] = text.charCodeAt(i)
  return new Response(bytes, { headers: { 'content-length': String(bytes.length) } })
}
/**
 * What is in a file from public/. In the single file nothing is asked for: an app that shows a file out of a chat may stop every
 * request, even one to a data address. Pictures and letters do not go that way.
 */
export const load = async (name: string, base?: string, inside = globalThis.berkas) => inside?.[name] ? unpack(inside[name]) : fetch(file(name, base, inside))
