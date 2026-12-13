import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const b = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', '--use-gl=angle', '--use-angle=metal', '--ignore-gpu-blocklist'],
})
const p = await b.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1.5,
  reducedMotion: 'reduce',
})
await p.goto('http://127.0.0.1:5264/ride.html')
await p.waitForSelector('main[data-renderer="webgl"]')
await p.evaluate(() => document.fonts.ready)
for (const [i, t] of [0, 8.6, 16, 25.4, 34, 46].entries()) {
  const { buf, w, h } = await p.evaluate(async (t) => {
    const el = document.querySelector('input')
    const canvas = document.getElementById('scene')
    // Read the transparent 3D layer in the same animation frame as its render.
    return await new Promise((resolve) => {
      el.value = t
      el.dispatchEvent(new Event('input'))
      requestAnimationFrame(() => {
        const c = document.createElement('canvas')
        c.width = canvas.width
        c.height = canvas.height
        const ctx = c.getContext('2d')
        ctx.drawImage(canvas, 0, 0)
        const { width: w, height: h } = c
        const data = ctx.getImageData(0, 0, w, h).data
        let l = w,
          r = 0,
          top = h,
          b = 0
        for (let i = 3; i < data.length; i += 4)
          if (data[i] > 20) {
            let x = (i >> 2) % w,
              y = Math.floor((i >> 2) / w)
            l = Math.min(l, x)
            r = Math.max(r, x)
            top = Math.min(top, y)
            b = Math.max(b, y)
          }
        if (r <= l) throw Error('Missing WebGL render')
        const out = document.createElement('canvas')
        out.width = r - l + 3
        out.height = b - top + 3
        out.getContext('2d').drawImage(c, -l + 1, -top + 1)
        resolve({ buf: out.toDataURL('image/webp', 0.91).split(',')[1], w: out.width, h: out.height })
      })
    })
  }, t)
  writeFileSync('public/ride/still-' + i + '.webp', Buffer.from(buf, 'base64'))
  console.log(i, w, h)
}
await b.close()
