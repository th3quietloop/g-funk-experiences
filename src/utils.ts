import { useEffect, useState } from 'react'

export const num = (n: number) => String(n).padStart(2, '0')
export const time = (seconds: number) => Math.floor(seconds / 60) + ':' + num(Math.floor(seconds % 60))
export const storageKey = 'gfunk2.'
export function useSaved<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey + key) || 'null') ?? initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(storageKey + key, JSON.stringify(value))
    } catch {
      /* Private browsing may disable storage. */
    }
  }, [value, key])
  return [value, setValue] as const
}

export function download(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
export function urlFor(id: string) {
  const url = new URL(location.pathname, location.origin)
  url.hash = id
  return url.href
}
export const spotify = (name: string) => 'https://open.spotify.com/search/' + encodeURIComponent(name)
export const video = (name: string) =>
  'https://www.youtube.com/results?search_query=' + encodeURIComponent(name + ' official audio')
export function searchKey(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}
