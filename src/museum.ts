import { createContext, useContext } from 'react'
export type View =
  | 'menu'
  | 'search'
  | 'crate'
  | 'album'
  | 'artist'
  | 'sources'
  | 'prints'
  | 'info'
  | 'signup'
  | 'naming'
  | 'timeline'
  | 'tribute'
  | 'curator'
  | 'ballot'
  | 'memory'
  | 'fanmap'
  | 'credits'
export type Page = { view: View; id: string }
export type ExhibitObject = 'turntable' | 'wheel'
export type Museum = {
  exhibit: ExhibitObject | null
  showObject: (object: ExhibitObject | null) => void
  open: (view: View, id?: string) => void
  close: () => void
  jump: (id: string) => void
  toast: (msg: string) => void
  saved: string[]
  visited: number[]
  toggle: (id: string) => void
  saveAll: (ids: string[]) => void
  play: (i: number) => void
}
export const Context = createContext<Museum>(null!)
export const useMuseum = () => useContext(Context)
export const shop = 'https://gfunk.shop/'
export const shows = 'https://warreng.com/'
