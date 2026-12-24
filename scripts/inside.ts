import fs from 'node:fs'

/** Files from public/ that the app asks for by name (src/lib/file.ts). The page that is one single file carries all of them. */
export const insideFiles = () => ['logo.svg', 'models.kl', 'models-hp.kl', ...['stills', 'tanda', 'bunyi'].flatMap((folder) => fs.readdirSync(`public/${folder}`).map((name) => `${folder}/${name}`))]
