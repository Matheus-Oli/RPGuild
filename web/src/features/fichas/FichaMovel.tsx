import { ArrowDown, ArrowUp } from 'lucide-react'
import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { cn } from '@/lib/utils'
import { CartaoDaFicha } from './CartaoDaFicha'
import { ordemDasAbas, recolhidosValidos, type LayoutDoCelular } from './layout'
import type { QualquerSistema } from './sistemas/registro'

interface FichaMovelProps {
  def: QualquerSistema
  salvo?: LayoutDoCelular
  organizando: boolean
  aoMudar: (layout: LayoutDoCelular) => void
}

const semOcultos = () => [] as string[]

const mover = (lista: string[], de: number, para: number) => {
  const nova = [...lista]
  const [id] = nova.splice(de, 1)
  nova.splice(para, 0, id)
  return nova
}

/**
 * O celular (< 1024 px): abas da definição, cada uma com os seus cards numa coluna. No modo
 * organizar, os cards da aba mudam de ordem (arrastando pela alça ou pelas setas) e recolhem.
 */
export function FichaMovel({ def, salvo, organizando, aoMudar }: FichaMovelProps) {
  const [aba, setAba] = useState(def.abas[0]?.id ?? '')
  const ordem = useMemo(() => ordemDasAbas(def, salvo), [def, salvo])
  const recolhidos = useMemo(() => recolhidosValidos(def, salvo?.collapsed), [def, salvo])
  const cartoes = useRef(new Map<string, HTMLElement>())
  const [arrastando, setArrastando] = useState<string | null>(null)

  const usarOcultos = def.useCardsOcultos ?? semOcultos
  const ocultos = usarOcultos()
  const ids = (ordem[aba] ?? []).filter((id) => !ocultos.includes(id))
  const guardar = (tabs: Record<string, string[]>, collapsed = recolhidos) =>
    aoMudar({ tabs, collapsed })
  const reordenar = (de: number, para: number) => guardar({ ...ordem, [aba]: mover(ids, de, para) })

  // Arrastar pela alça: o card troca de lugar quando passa do meio do vizinho.
  const comecar = (id: string) => (e: PointerEvent<HTMLElement>) => {
    if (!organizando) return
    e.preventDefault()
    setArrastando(id)
    let atual = [...ids]
    const mexer = (ev: globalThis.PointerEvent) => {
      const de = atual.indexOf(id)
      const para = atual.findIndex((outro) => {
        const r = cartoes.current.get(outro)?.getBoundingClientRect()
        return r ? ev.clientY < r.top + r.height / 2 : false
      })
      const alvo = para === -1 ? atual.length - 1 : para > de ? para - 1 : para
      if (alvo !== de) {
        atual = mover(atual, de, alvo)
        guardar({ ...ordem, [aba]: atual })
      }
    }
    const soltar = () => {
      setArrastando(null)
      window.removeEventListener('pointermove', mexer)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', soltar)
    }
    window.addEventListener('pointermove', mexer)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)
  }

  return (
    <div className="fm">
      <div className="fm-abas" role="tablist" aria-label="Partes da ficha" data-tour="ficha-abas">
        {def.abas.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={a.id === aba}
            onClick={() => setAba(a.id)}
          >
            {a.rotulo}
          </button>
        ))}
      </div>
      <div className={cn('fm-cards', organizando && 'org')} role="tabpanel">
        {ids.map((id, i) => {
          const card = def.cards.find((c) => c.id === id)
          if (!card) return null
          return (
            <CartaoDaFicha
              key={id}
              ref={(el) => {
                if (el) cartoes.current.set(id, el)
                else cartoes.current.delete(id)
              }}
              className={cn(arrastando === id && 'arrastando')}
              card={card}
              tour={card.tour}
              organizando={organizando}
              marcarDica={id === def.abas[0]?.cards[0]}
              aoPegarAlca={comecar(id)}
              recolhido={recolhidos.includes(id)}
              aoRecolher={() =>
                guardar(
                  ordem,
                  recolhidos.includes(id)
                    ? recolhidos.filter((r) => r !== id)
                    : [...recolhidos, id],
                )
              }
              controles={
                organizando && (
                  <span className="fm-setas">
                    <button
                      type="button"
                      aria-label={`Subir ${card.titulo}`}
                      disabled={i === 0}
                      onClick={() => reordenar(i, i - 1)}
                    >
                      <ArrowUp aria-hidden="true" size={15} strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Descer ${card.titulo}`}
                      disabled={i === ids.length - 1}
                      onClick={() => reordenar(i, i + 1)}
                    >
                      <ArrowDown aria-hidden="true" size={15} strokeWidth={2} />
                    </button>
                  </span>
                )
              }
            />
          )
        })}
      </div>
    </div>
  )
}
