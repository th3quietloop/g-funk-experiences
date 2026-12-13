import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useMuseum } from '../museum'

export function Stage({ name, kind, children }: { name: string; kind: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { showObject } = useMuseum()
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  function exit() {
    const el = ref.current!
    if (el.dataset.done) return
    const finish = () => showObject(null)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish()
      return
    }
    el.dataset.done = 'yes'
    el.animate([{ clipPath: 'inset(0)' }, { clipPath: 'inset(0 0 100% 0)' }], {
      duration: 315,
      easing: 'cubic-bezier(.73,0,.24,1)',
      fill: 'forwards',
    }).finished.then(finish, () => {})
  }
  return createPortal(
    <dialog
      aria-label={name}
      ref={ref}
      className={'stage ' + kind}
      onCancel={(e) => {
        e.preventDefault()
        exit()
      }}
    >
      <div className="stage-top">
        <span>g funk Museum</span>
        <span className="stage-name">{name}</span>
        <button aria-label={'Close ' + name} className="circle" onClick={exit}>
          <X />
        </button>
      </div>
      {children}
    </dialog>,
    document.body,
  )
}
