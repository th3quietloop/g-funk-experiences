import { useRef, useState } from 'react'
import { Check, Circle, Download, FlipHorizontal2, Pause, Play, Undo2, Upload } from 'lucide-react'
import { grooves, renderWave, type Pattern } from '../groove'
import { useTransport } from '../useTransport'
import { download, useSaved } from '../utils'
import { Cassette, coverPng, inks } from './Cassette'
import { Stage } from './Stage'
import { readTape, type TapeData } from './tapeFile'
import './tape.css'

const blank: TapeData = { version: 1, title: 'Pacific Coast', ink: 0, sides: [null, null] }
const key = 'g-funk-tape.json'
const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer())
const details = (p: Pattern) => grooves[p.preset].name + '  /  ' + p.bpm + ' BPM  /  ' + p.swing + '% swing'

export function Tape({ beat, load }: { beat: Pattern; load: (p: Pattern) => void }) {
  const [tape, setTape] = useSaved('tape', blank)
  const [side, setSide] = useSaved('side', 0)
  const [prior, remember] = useState<TapeData | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, say] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const p = tape.sides[side],
    letter = 'AB'[side]
  const { playing, start, stop } = useTransport('tape', p)
  const audible = beat.steps.some((row, i) => row.length && !beat.muted[i])
  const face = { title: tape.title, ink: tape.ink, side: letter, detail: p ? details(p) : 'Blank' }
  function flip(i: number) {
    stop()
    setSide(i)
    say('')
  }
  function replace(next: TapeData) {
    stop()
    remember(tape)
    setTape(next)
  }
  function record() {
    replace({ ...tape, sides: tape.sides.map((s, i) => (i === side ? beat : s)) })
    say('Recorded side ' + letter)
  }
  async function exportFile(zip: boolean) {
    say('')
    setBusy(true)
    try {
      const png = await coverPng(face)
      if (!zip) {
        download(png, 'g-funk-cover-' + letter + '.png')
        return
      }
      const { strToU8, zipSync } = await import('fflate')
      const files: Record<string, Uint8Array> = {
        'cover.png': await bytes(png),
        [key]: strToU8(JSON.stringify(tape, null, 2)),
      }
      for (const [i, pattern] of tape.sides.entries()) {
        if (pattern) files['side-' + 'AB'[i] + '.wav'] = await bytes(await renderWave(pattern, false))
      }
      const archive = zipSync(files, { level: 0 })
      download(new Blob([archive.slice().buffer], { type: 'application/zip' }), 'g-funk-tape.zip')
      say('Tape exported')
    } catch {
      say('Couldn’t save this tape. Try again.')
    } finally {
      setBusy(false)
    }
  }
  async function openFile(file: File) {
    setBusy(true)
    try {
      const zip = file.name.toLowerCase().endsWith('.zip')
      if (file.size > (zip ? 32 * 1024 * 1024 : 16384)) throw Error()
      let json: string
      if (zip) {
        const { unzipSync, strFromU8 } = await import('fflate')
        // Only our stored, uncompressed pattern file is needed. Never unpack audio.
        const data = unzipSync(await bytes(file), {
          filter: (f) =>
            f.name === key && f.compression === 0 && f.size <= 16384 && f.size === f.originalSize,
        })[key]
        if (!data) throw Error()
        json = strFromU8(data)
      } else json = await file.text()
      const next = readTape(json)
      replace(next)
      setSide(next.sides[0] ? 0 : 1)
      say('Tape opened. Your Beat Lab pattern is unchanged.')
    } catch {
      say('Choose a Beat tape ZIP or JSON file.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Stage name="Beat tape" kind="mixtape">
      <div className="stage-body">
        <div className="stage-object">
          <button className="flip-tape" onClick={() => flip(1 - side)} aria-label="Flip tape">
            <div className="face" key={side}>
              <Cassette face={face} playing={playing} />
            </div>
            <span className="hint">
              <FlipHorizontal2 size={17} />
              Flip tape
            </span>
          </button>
        </div>
        <div className="stage-controls">
          <div className="tape-sides">
            {[0, 1].map((i) => (
              <button key={i} aria-pressed={i === side} onClick={() => flip(i)}>
                Side {'AB'[i]}
              </button>
            ))}
          </div>
          <div className="tape-label">
            <input
              aria-label="Tape name"
              placeholder="Name your tape"
              maxLength={26}
              value={tape.title}
              onChange={(e) => setTape({ ...tape, title: e.target.value })}
            />
            <div className="inks" role="group" aria-label="Label color">
              {inks.map(([name, color], i) => (
                <button
                  aria-label={name}
                  title={name}
                  key={i}
                  aria-pressed={i === tape.ink}
                  onClick={() => setTape({ ...tape, ink: i })}
                >
                  <span style={{ backgroundColor: color }}>{i === tape.ink && <Check size={16} />}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="stage-band tape-record">
            <span className="mono">
              {audible
                ? 'Beat Lab  /  ' + grooves[beat.preset].name + '  /  ' + beat.bpm + ' BPM'
                : 'Add notes in Beat Lab to record'}
            </span>
            <button className="pill" disabled={busy || !audible} onClick={record}>
              <Circle fill="#c6371a" stroke="none" size={16} />
              {p ? 'Replace' : 'Record'} side {letter}
            </button>
            {prior && (
              <button
                className="tape-tool"
                disabled={busy}
                onClick={() => {
                  stop()
                  setTape(prior)
                  remember(null)
                  say('Previous tape restored')
                }}
              >
                <Undo2 />
                Undo
              </button>
            )}
          </div>
          <div className="tape-listen">
            <button
              className="circle"
              disabled={!p}
              aria-label={(playing ? 'Stop' : 'Play') + ' side ' + letter}
              onClick={start}
            >
              {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
            </button>
            <b>{p ? grooves[p.preset].name + ' · ' + p.bpm + ' BPM' : 'Blank side'}</b>
            <button className="tape-tool" disabled={!p} onClick={() => p && load(p)}>
              Load in Beat Lab
            </button>
          </div>
          <div className="stage-band tape-files">
            <button
              className="tape-tool"
              disabled={busy || !tape.sides.some(Boolean)}
              onClick={() => exportFile(true)}
            >
              <Download />
              {busy ? 'Working…' : 'Tape ZIP'}
            </button>
            <button className="tape-tool" disabled={busy} onClick={() => exportFile(false)}>
              <Download />
              Cover PNG
            </button>
            <button className="tape-tool" onClick={() => input.current?.click()} disabled={busy}>
              <Upload />
              Open tape
            </button>
            <input
              hidden
              type="file"
              ref={input}
              accept=".json,.zip"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void openFile(file)
                e.target.value = ''
              }}
            />
          </div>
          <p role="status">{status}</p>
        </div>
      </div>
    </Stage>
  )
}
