import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useBandejaEscolhida } from '@/components/comum/bandejaDeDados'
import { Dados3D, type Dados3DHandle } from '@/components/comum/Dados3D'
import { cn } from '@/lib/utils'

/** Pausa antes de cada passo da conversa (ms). O terceiro é a rolagem. */
const TEMPOS = [500, 1500, 1500, 0, 900]

/**
 * Chat, na Início: a conversa aparece aos poucos e a rolagem cai na bandeja com os dados 3D do site.
 * Clicar na bandeja rola de novo.
 */
export function MesaConversando() {
  const ref = useRef<HTMLDivElement>(null)
  const dados = useRef<Dados3DHandle>(null)
  const bandeja = useBandejaEscolhida()
  const [passo, setPasso] = useState(0)
  const [valor, setValor] = useState<number | null>(null)
  const [som, setSom] = useState(false)
  const rolando = useRef(false)

  const rolar = async (n = 1 + Math.floor(Math.random() * 20)) => {
    if (rolando.current) return
    rolando.current = true
    setValor(null)
    try {
      await dados.current?.rolar(`1d20@${n}`)
    } catch {
      /* sem WebGL: só o resultado */
    }
    setValor(n)
    rolando.current = false
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let vivo = true
    const espera = (ms: number) => new Promise((ok) => window.setTimeout(ok, ms))
    const contar = async () => {
      for (let i = 0; i < TEMPOS.length; i++) {
        await espera(TEMPOS[i])
        if (!vivo) return
        setPasso(i + 1)
        if (i === 2) await rolar(20)
      }
    }
    const obs = new IntersectionObserver(
      (e) => {
        if (!e.some((x) => x.isIntersecting)) return
        obs.disconnect()
        void contar()
      },
      { threshold: 0.45 },
    )
    obs.observe(el)
    return () => {
      vivo = false
      obs.disconnect()
    }
  }, [])

  const f = bandeja.formato
  return (
    <div ref={ref} className="vis-in conversa">
      <div className="conversa-chat">
        <p
          className={cn('conversa-b', passo >= 1 && 'on')}
          style={{ '--c': '#b3541e' } as CSSProperties}
        >
          <b>Pedro</b>A ponte caiu. Quem pula primeiro?
        </p>
        <p
          className={cn('conversa-b', passo >= 2 && 'on')}
          style={{ '--c': '#2f6db0' } as CSSProperties}
        >
          <b>Ana</b>Eu! Segura a corda.
        </p>
        <button
          type="button"
          className={cn('conversa-rola', passo >= 3 && 'on')}
          aria-label="Rolar 1d20 de novo"
          onClick={() => {
            setSom(true)
            void rolar()
          }}
        >
          <span className="conversa-bandeja">
            <img src={bandeja.src} alt="" width={f.largura} height={f.altura} />
            <Dados3D
              ref={dados}
              className="bandeja-dados"
              limite={f.contorno}
              folga={f.folga}
              reducao={f.reducao}
              forca={1.8}
              escala={0.72}
              sons={som}
            />
          </span>
          <span className="conversa-res">
            <small>Ana rolou</small>
            <b>Atletismo</b>
            <strong className={cn(valor !== null && 'on', valor === 20 && 'vinte')}>
              {valor === null ? '' : valor + 5}
            </strong>
            <small>
              {valor === null ? 'Rolando…' : valor === 20 ? '20 natural!' : `${valor} + 5`}
            </small>
          </span>
        </button>
        <p
          className={cn('conversa-b', passo >= 5 && 'on')}
          style={{ '--c': '#2f7d4a' } as CSSProperties}
        >
          <b>Marina</b>Passou com sobra!
        </p>
      </div>
    </div>
  )
}
