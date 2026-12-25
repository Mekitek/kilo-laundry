// Puts the built site on the branch gh-pages, which GitHub Pages shows: npm run live, then git push origin gh-pages.
// The branch holds only what visitors get. The files here and the current branch stay as they are.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const dist = path.resolve('dist'), room = fs.mkdtempSync(path.join(os.tmpdir(), 'kilo-'))
const git = (words: string[], env = {}) => execFileSync('git', words, { encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }).trim()
const commitOf = (name: string) => { try { return git(['rev-parse', '--verify', '--quiet', `${name}^{commit}`]) } catch { return '' } }

if (git(['status', '--porcelain'])) throw new Error('commit first: the live site has to be something that is in the repository')
// Without this file GitHub would run the site through Jekyll first.
fs.writeFileSync(path.join(dist, '.nojekyll'), '')
// An own index, so that the one of the current branch is not touched.
const own = { GIT_INDEX_FILE: path.join(room, 'index'), GIT_DIR: path.resolve(git(['rev-parse', '--git-dir'])), GIT_WORK_TREE: dist }
git(['-c', 'core.autocrlf=false', '-C', dist, 'add', '--all', '--force'], own)
const tree = git(['write-tree'], own), before = commitOf('origin/gh-pages') || commitOf('gh-pages')
fs.rmSync(room, { recursive: true })
if (before && git(['rev-parse', `${before}^{tree}`]) === tree) console.log('the live site is already this one')
else {
  const commit = git(['commit-tree', tree, ...(before ? ['-p', before] : []), '-m', `Site from ${git(['rev-parse', '--short', 'HEAD'])}`])
  git(['update-ref', 'refs/heads/gh-pages', commit])
  console.log(`gh-pages: ${git(['ls-tree', '-r', '--name-only', commit]).split('\n').length} files`)
}
