declare global {
  /** Only in the version that is one single file (scripts/one-file.ts): every picture and model by its name, as a data address. */
  var berkas: Record<string, string> | undefined
}
/** Address of a file from public/. */
export const file = (name: string, base: string = import.meta.env.BASE_URL, inside = globalThis.berkas) => inside?.[name] ?? base + name
