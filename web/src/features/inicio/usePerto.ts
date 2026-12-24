import { useEffect, useRef, useState } from 'react'

/** Avisa quando o elemento chega perto da tela (e fica assim): é a hora de baixar o que é pesado. */
export function usePerto<T extends Element>() {
  const ref = useRef<T>(null)
  const [perto, setPerto] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          setPerto(true)
          obs.disconnect()
        }
      },
      { rootMargin: '300px 0px' },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return [ref, perto] as const
}
