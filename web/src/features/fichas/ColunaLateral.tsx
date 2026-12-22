import { useLayoutEffect, useRef, type ReactNode } from 'react'

/** Onde a coluna prende ao rolar (o `top` do `.fx-lateral`). */
const TOPO_PRESO = 100
/** Os botões flutuantes (Documentos e Bandeja), com a margem de cima. */
const BOTOES = 132
/** Em telas baixas a coluna não encolhe além disto. */
const MINIMO = 340

/**
 * A coluna da direita no PC: Rolagens e, abaixo, o que o sistema deixa à vista. Guarda em `--livre`
 * a altura entre o topo dela e os botões flutuantes. No começo da ficha o cabeçalho ocupa parte da
 * tela, e só o CSS não sabe quanto sobra.
 */
export function ColunaLateral({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const medir = () => {
      const topo = Math.max(TOPO_PRESO, el.getBoundingClientRect().top)
      const livre = Math.max(MINIMO, window.innerHeight - topo - BOTOES)
      el.style.setProperty('--livre', `${Math.round(livre)}px`)
    }
    medir()
    window.addEventListener('scroll', medir, { passive: true })
    window.addEventListener('resize', medir)
    // O cabeçalho pode mudar de altura (organizar a ficha, nome que quebra em duas linhas).
    const observador = new ResizeObserver(medir)
    observador.observe(document.body)
    return () => {
      window.removeEventListener('scroll', medir)
      window.removeEventListener('resize', medir)
      observador.disconnect()
    }
  }, [])

  return (
    <div ref={ref} className="fx-lateral">
      {children}
    </div>
  )
}
