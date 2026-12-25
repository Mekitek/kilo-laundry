// Only in the file that measures itself (npm run one-file -- [path] --ukur): goes through the whole page once and shows how smooth it was.
// It sends nothing anywhere. The visitor of the real page never gets this.

/** gaps: milliseconds between the drawn pictures. Late: the screen had to show the same picture again. */
export function tally(gaps) {
  if (!gaps.length) return { fps: 0, late: 0, worst: 0 }
  const all = gaps.reduce((a, b) => a + b, 0)
  return { fps: Math.round((1000 * gaps.length) / all), late: Math.round((1000 * gaps.filter((g) => g > 25).length) / gaps.length) / 10, worst: Math.round(Math.max(...gaps)) }
}

const SCENES = [['beranda', 'Laut'], ['menyelam', 'Masuk mesin'], ['tabung', 'Tabung'], ['harga', 'Harga'], ['layanan', 'Bawah laut'], ['cabang', 'Cabang'], ['selesai', 'Gelembung']]
const STYLE = 'position:fixed;z-index:99;left:12px;right:12px;margin:auto;max-width:460px;border-radius:22px;background:rgb(8 34 70/.94);color:#fff;font:500 15px/1.45 var(--teks,sans-serif);box-shadow:0 18px 50px rgb(3 24 60/.5);'

export function measure() {
  const beat = window.requestAnimationFrame.bind(window), P = WebGL2RenderingContext.prototype
  let draws = 0, work = 0, canvas = null, on = false
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const real = P[name]
    P[name] = function (...what) {
      draws++
      canvas = this.canvas
      return real.apply(this, what)
    }
  }
  const pictures = []
  window.requestAnimationFrame = (then) => beat((now) => {
    const before = draws, start = performance.now()
    then(now)
    work = performance.now() - start
    if (on && draws > before) pictures.push({ now, work, at: scrollY })
  })
  const wait = (ms) => new Promise((done) => setTimeout(done, ms)), frame = () => new Promise(beat)
  const box = document.createElement('div')

  const run = async () => {
    box.style.cssText = `${STYLE}top:12px;padding:12px 18px;text-align:center`
    box.textContent = 'Sedang mengukur, sekitar 30 detik. Jangan sentuh layar dulu ya.'
    document.body.append(box)
    scrollTo({ top: 0, behavior: 'instant' })
    await wait(1800)
    const beats = []
    for (let i = 0, last = await frame(); i < 50; i++) {
      const now = await frame()
      beats.push(now - last)
      last = now
    }
    const screen = Math.round(1000 / beats.sort((a, b) => a - b)[25]), first = canvas.width / innerWidth, tops = SCENES.map(([id]) => document.getElementById(id).getBoundingClientRect().top + scrollY)
    pictures.length = 0
    on = true
    // Like a thumb: a swipe, a short look, the next swipe.
    const end = document.documentElement.scrollHeight - innerHeight
    for (let from = 0; from < end;) {
      const to = Math.min(end, from + innerHeight * 0.75), start = await frame()
      for (let part = 0; part < 1;) {
        part = Math.min(1, ((await frame()) - start) / 700)
        scrollTo({ top: from + (to - from) * (1 - (1 - part) ** 3), behavior: 'instant' })
      }
      from = to
      await wait(320)
    }
    on = false
    const gaps = pictures.slice(1).map((p, i) => ({ gap: p.now - pictures[i].now, at: p.at })), all = tally(gaps.map((g) => g.gap)), works = pictures.map((p) => p.work).sort((a, b) => a - b)
    const gl = canvas.getContext('webgl2'), info = gl.getExtension('WEBGL_debug_renderer_info')
    const row = (name, value) => `<div style="display:flex;justify-content:space-between;gap:16px;border-top:1px solid rgb(255 255 255/.16);padding:5px 0"><span style="opacity:.75">${name}</span><b style="text-align:right">${value}</b></div>`
    box.style.cssText = `${STYLE}top:0;bottom:0;height:max-content;max-height:92dvh;overflow:auto;padding:18px 20px`
    box.innerHTML = `<div style="font:400 30px/1.1 var(--judul,sans-serif);margin-bottom:10px">${all.fps} gambar per detik</div>`
      + row('Telat', `${all.late}%`) + row('Jeda terlama', `${all.worst} ms`) + row('Layar', `${screen} Hz, ${innerWidth} x ${innerHeight}, ${devicePixelRatio.toFixed(2)}`)
      + row('Titik per piksel', `${first.toFixed(2)} lalu ${(canvas.width / innerWidth).toFixed(2)}`) + row('Kerja prosesor', `${works[works.length >> 1].toFixed(1)} ms, berat ${works[Math.floor(works.length * 0.95)].toFixed(1)} ms`)
      + row('Chip gambar', String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/[<&]/g, ' '))
      + SCENES.map(([, name], i) => {
        const one = tally(gaps.filter((g) => g.at >= tops[i] && g.at < (tops[i + 1] ?? 1e9)).map((g) => g.gap))
        return row(name, `${one.fps}, telat ${one.late}%, ${one.worst} ms`)
      }).join('')
      + '<p style="margin:12px 0 10px">Foto layar ini, lalu kirim ke aku ya.</p>'
    for (const [name, then] of [['Ukur lagi', run], ['Tutup', () => {}]]) {
      const button = document.createElement('button')
      button.textContent = name
      button.style.cssText = 'margin-right:10px;padding:10px 18px;border:0;border-radius:99px;background:#ffd84d;color:#08224a;font:inherit'
      button.onclick = () => {
        box.remove()
        void then()
      }
      box.append(button)
    }
  }
  const ready = setInterval(() => {
    if (!document.querySelector('canvas[data-siap]') || 'muat' in document.documentElement.dataset) return
    clearInterval(ready)
    void run()
  }, 200)
}
