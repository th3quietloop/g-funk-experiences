import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
const dir = process.cwd()
mkdirSync('docs/ride', { recursive: true })
const fps = 30,
  seconds = 50
const b = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', '--use-gl=angle', '--use-angle=metal', '--ignore-gpu-blocklist'],
})
const p = await b.newPage({ viewport: { width: 1728, height: 1080 } })
const rec = spawn(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    '-r',
    String(fps),
    '-f',
    'image2pipe',
    '-c:v',
    'mjpeg',
    '-i',
    'pipe:0',
    '-an',
    '-c:v',
    'libx264',
    '-threads',
    '6',
    '-preset',
    'fast',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '16',
    '-movflags',
    '+faststart',
    '-t',
    '50',
    dir + '/docs/ride/Low-and-Slow-1080p.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
const finished = once(rec, 'close')
try {
  p.on('pageerror', (err) => console.log(err.message))
  // Drive the same animation as the player at exactly 30 fps, regardless of render speed.
  await p.addInitScript(() => {
    window.__seconds = 0
    const frame = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (callback) => frame(() => callback(window.__seconds * 1000))
    Object.defineProperty(performance, 'now', { value: () => window.__seconds * 1000 })
  })
  await p.goto(process.env.RIDE_URL || 'http://127.0.0.1:5264/ride.html')
  await p.waitForSelector('main[data-renderer=webgl]')
  await p.evaluate(() => document.fonts.ready)
  await p.addStyleTag({
    content:
      'nav, footer, #line, #status {display:none!important} .side p,.demo p{font:500 1.54vw/1.33 Arial,sans-serif}.demo p{bottom:8.5%}.side p{max-width:29ch} #home{pointer-events:none}',
  })
  await p.evaluate(() => {
    document.querySelector('#ride').dataset.capture = 'silent'
    document.querySelector('#run').click()
  })
  const client = await p.context().newCDPSession(p)
  for (let i = 0; i < fps * seconds; i++) {
    const t = i / fps
    await p.evaluate(async (t) => {
      window.__seconds = t
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    }, t)
    const { data } = await client.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 95,
      fromSurface: true,
      optimizeForSpeed: true,
    })
    const buf = Buffer.from(data, 'base64')
    if (!rec.stdin.write(buf)) await once(rec.stdin, 'drain')
    if (i % 150 === 0) console.log(i, new Date().toISOString())
  }
} finally {
  rec.stdin.end()
  await b.close()
}
const [code] = await finished
if (code !== 0) throw new Error('Video encoding failed')
