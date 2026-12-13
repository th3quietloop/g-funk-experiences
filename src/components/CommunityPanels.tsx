import { useState, type FormEvent, lazy, Suspense } from 'react'
import { Check, ArrowUpRight } from 'lucide-react'
import { useCommunity, regions } from '../community'
import { useMuseum, shop, shows } from '../museum'
import { cover, record } from '../catalog'
import { Outside } from './Shared'
import { spotify } from '../utils'
const FanMap = lazy(() => import('./FanMap'))
function Request({
  children,
  action,
  submit,
  complete,
}: {
  children: React.ReactNode
  action: string
  submit: string
  complete: string
}) {
  const { api } = useCommunity()
  const [msg, report] = useState(''),
    [done, finish] = useState(false),
    [busy, wait] = useState(false)
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    wait(true)
    try {
      await api(action, { ...fields, region: Number(fields.region) })
      finish(true)
    } catch (err) {
      report((err as Error).message)
    } finally {
      wait(false)
    }
  }
  if (done) return <p role="status">{complete}</p>
  return (
    <form onSubmit={send} className="request">
      {children}
      {msg && <p role="alert">{msg}</p>}
      <button className="pill" disabled={busy}>
        {busy ? 'Saving…' : submit}
      </button>
    </form>
  )
}
export function MemoryForm() {
  const { data } = useCommunity()
  return (
    <>
      <p>When did you first hear g funk?</p>
      <Request
        action="memory"
        submit="Send for review"
        complete="Saved for review. Approved memories appear on the wall and regional map."
      >
        <label>
          Your memory
          <textarea name="story" maxLength={260} required rows={4} />
        </label>
        <label>
          City
          <input name="city" required maxLength={52} />
        </label>
        <label>
          Region
          <select name="region" required defaultValue="">
            <option value="" disabled>
              Choose a region
            </option>
            {regions.map((r, i) => (
              <option key={r} value={i}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label>
          First name (optional)
          <input name="name" maxLength={32} />
        </label>
        <small>Reviewed before appearing on this museum’s wall and map. Leave out private details.</small>
      </Request>
      {data.pending > 0 && <p className="mono">{data.pending} in review</p>}
    </>
  )
}
export function Signup() {
  const { data } = useCommunity()
  const [phone, setPhone] = useState('')
  return (
    <>
      <div className="listen">
        <Outside href={shop}>Shop</Outside>
        <Outside href={shows}>Tour dates</Outside>
      </div>
      <p>Drop and show alerts</p>
      {data.joined ? (
        <Request action="leave" submit="Withdraw request" complete="Request removed.">
          <p>You’ve saved a request on this server. No messages have been sent.</p>
        </Request>
      ) : (
        <Request key="signup" action="join" submit="Save request" complete="Request saved.">
          <label>
            Email
            <input type="email" name="email" autoComplete="email" required maxLength={254} />
          </label>
          <label>
            Mobile number (optional)
            <input
              type="tel"
              value={phone}
              autoComplete="tel"
              onChange={(e) => setPhone(e.target.value)}
              name="phone"
              maxLength={30}
            />
          </label>
          <label className="check">
            <input type="checkbox" name="consent" required />I want email updates about drops and shows.
          </label>
          {phone && (
            <label className="check">
              <input type="checkbox" name="sms" required />I also want text updates.
            </label>
          )}
          <small>The museum saves your contact details privately. No messages are sent. Withdraw here anytime.</small>
        </Request>
      )}
    </>
  )
}
const ballot = ['DJ Quik / Tonite', '2Pac & Snoop Dogg / 2 of Amerikaz Most Wanted', 'Domino / Getto Jam']
export function Vote() {
  const { data, api, online } = useCommunity()
  const [msg, report] = useState('')
  const total = data.counts.reduce((a, b) => a + b, 0)
  const [busy, setBusy] = useState(false)
  return (
    <>
      <p>Pick the next track for the fan playlist. Change your vote anytime.</p>
      {ballot.map((s, i) => (
        <button
          className="row ballot"
          disabled={busy}
          key={s}
          aria-pressed={data.vote === i}
          onClick={async () => {
            setBusy(true)
            try {
              await api('vote', { choice: i })
              report('Vote saved.')
            } catch (err) {
              report((err as Error).message)
            } finally {
              setBusy(false)
            }
          }}
        >
          {data.vote === i && <Check />}
          <span>{s}</span>
          <b>{data.counts[i]}</b>
        </button>
      ))}
      <p className="mono">{online ? total + (total === 1 ? ' vote' : ' votes') : 'Voting offline'}</p>
      <p role="status">{msg}</p>
    </>
  )
}
export function MapPanel() {
  return (
    <Suspense fallback={<p>Loading map…</p>}>
      <FanMap />
    </Suspense>
  )
}
const picks = ['hustlers', 'name', 'chronic', 'regulate', 'seven']
export function Picks() {
  const { open, saveAll, saved } = useMuseum()
  const all = picks.every((i) => saved.includes(i))
  return (
    <>
      <p>From Pomona to Long Beach, in five records.</p>
      {picks.map((id) => {
        const a = record(id)
        return (
          <button key={id} onClick={() => open('album', id)} className="stack-line">
            <img src={cover(id)} alt="" />
            <span>
              {a.title}
              <small>{a.cue}</small>
            </span>
          </button>
        )
      })}
      <button className="pill" onClick={() => (all ? open('crate') : saveAll(picks))}>
        {all ? 'Open crate' : 'Save all five'}
      </button>
    </>
  )
}
export function Tribute() {
  return (
    <div className="stack">
      {[
        ['nate', 'Nate Dogg', 'Regulate'],
        ['roger', 'Roger Troutman', 'California Love'],
        ['pac', '2Pac', 'All Eyez on Me'],
        ['johnny', 'Johnny J', '2Pac How Do U Want It'],
        ['nipsey', 'Nipsey Hussle', 'Victory Lap'],
      ].map(([id, name, cut]) => (
        <a className="stack-line" key={id} target="_blank" rel="noreferrer" href={spotify(name + ' ' + cut)}>
          <img src={'/portraits/' + id + '.webp'} alt="" />
          <span>
            {name}
            <small>{cut}</small>
          </span>
          <ArrowUpRight />
        </a>
      ))}
    </div>
  )
}
