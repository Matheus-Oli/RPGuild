import { useViewport } from '@xyflow/react'
import { MessageSquare, Trash2, X } from 'lucide-react'
import { useLayoutEffect, useRef, type ComponentProps, type CSSProperties } from 'react'
import { Botao } from './Botao'
import { Comentarios } from './Comentarios'
import { corDaPessoa } from './cores'
import { TAMANHO_DO_BALAO, type Ponto } from './geometria'

const FOLGA = 10

/** O balão: a inicial e a cor de quem abriu a conversa, e quantos comentários ela tem. */
export function DesenhoDoBalao({
  nome,
  userId,
  quantos = 0,
}: {
  nome?: string
  userId?: string | null
  quantos?: number
}) {
  return (
    <div
      className="mm-balao"
      title={nome && `Comentário de ${nome}`}
      style={(userId ? { '--mm-cor': corDaPessoa(userId) } : {}) as CSSProperties}
    >
      {nome ? (
        nome.trim().charAt(0).toUpperCase()
      ) : (
        <MessageSquare aria-hidden="true" size={16} strokeWidth={2} />
      )}
      {quantos > 1 && <b>{quantos}</b>}
    </div>
  )
}

/** A conversa aberta do lado do balão, que segue o ponto dela na tela. */
export function BalaoDeComentario({
  onde,
  novo,
  podeEditar,
  aoFechar,
  aoApagar,
  partes,
}: {
  /** A ponta do balão, no espaço do quadro. */
  onde: Ponto
  /** Ainda não está no quadro: o balão é desenhado aqui. */
  novo: boolean
  podeEditar: boolean
  aoFechar: () => void
  /** Tira o balão do quadro, com a conversa. */
  aoApagar?: () => void
  partes: ComponentProps<typeof Comentarios>
}) {
  const caixa = useRef<HTMLDivElement>(null)
  const { x: vx, y: vy, zoom } = useViewport()
  const ponta = { x: onde.x * zoom + vx, y: onde.y * zoom + vy }

  // Sem lista de dependências: a caixa cresce com a conversa.
  useLayoutEffect(() => {
    const el = caixa.current
    if (!el) return
    const cabe = (v: number, tamanho: number, total: number) =>
      Math.max(FOLGA, Math.min(v, total - tamanho - FOLGA))
    const { offsetWidth: largura, offsetHeight: altura } = el
    const direita = ponta.x + TAMANHO_DO_BALAO + 2 * FOLGA
    const x =
      direita + largura + FOLGA <= window.innerWidth
        ? direita
        : cabe(ponta.x - largura - FOLGA, largura, window.innerWidth)
    // Sem lugar de nenhum lado (celular), a caixa vai para baixo ou para cima do balão.
    const doLado = x >= direita || x + largura <= ponta.x
    const embaixo = ponta.y + FOLGA
    const y = doLado
      ? ponta.y - TAMANHO_DO_BALAO
      : embaixo + altura + FOLGA <= window.innerHeight
        ? embaixo
        : ponta.y - TAMANHO_DO_BALAO - altura - FOLGA
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(cabe(y, altura, window.innerHeight))}px)`
  })

  return (
    <>
      {novo && (
        <div
          className="mm-balao-novo"
          style={{ transform: `translate(${ponta.x}px, ${ponta.y - TAMANHO_DO_BALAO}px)` }}
        >
          <DesenhoDoBalao />
        </div>
      )}
      <div
        ref={caixa}
        className="mm-painel mm-conversa"
        role="dialog"
        aria-label={novo ? 'Novo comentário' : 'Comentários'}
        onKeyDown={(e) => e.key === 'Escape' && aoFechar()}
      >
        <div className="mm-conversa-topo">
          <h2 className="mm-rotulo">{novo ? 'Novo comentário' : 'Comentários'}</h2>
          {podeEditar && !novo && aoApagar && (
            <Botao icone={Trash2} rotulo="Tirar o balão do quadro" onClick={aoApagar} />
          )}
          <Botao icone={X} rotulo="Fechar" onClick={aoFechar} />
        </div>
        <Comentarios {...partes} vazio="" focar={novo} />
      </div>
    </>
  )
}
