import type { CSSProperties, PointerEvent, ReactNode, Ref } from 'react'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import type { Pessoa } from '@/lib/api/campanhas'
import { iniciais } from '@/lib/pessoas'
import { cn } from '@/lib/utils'

type TomDaEtiqueta = 'neutra' | 'mestre' | 'jogador' | 'hero' | 'hero-forte'

/** Etiqueta arredondada do protótipo ("D&D 2024", "MESTRE", "JOGADOR"). */
export function Etiqueta({
  tom = 'neutra',
  children,
}: {
  tom?: TomDaEtiqueta
  children: ReactNode
}) {
  return <span className={cn('etq', `etq-${tom}`)}>{children}</span>
}

/** A imagem da campanha como fundo; sem imagem, o papiro escuro com o brasão. */
export function FundoDaCampanha({
  ref,
  url,
  className,
  style,
  children,
}: {
  ref?: Ref<HTMLDivElement>
  url: string | null
  className?: string
  style?: CSSProperties
  children?: ReactNode
}) {
  return (
    <div
      ref={ref}
      className={cn('camp-fundo', !url && 'camp-sem-imagem', className)}
      style={url ? { ...style, backgroundImage: `url("${url}")` } : style}
    >
      {children}
    </div>
  )
}

/** Inclina a dica do avatar para o lado do cursor, como no protótipo. */
function inclinarDica(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width / 2)))
  el.style.setProperty('--rot', `${(x * 12).toFixed(1)}deg`)
  el.style.setProperty('--tx', `${(x * 14).toFixed(1)}px`)
}

function endireitarDica(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--rot', '0deg')
  e.currentTarget.style.setProperty('--tx', '0px')
}

export interface AvatarNaFila {
  pessoa: Pessoa
  /** Segunda linha da dica ("Mestre · você", "vai"). */
  detalhe: string
  mestre?: boolean
  /** Cor do anel em volta do avatar (a resposta à sessão). */
  anel?: string
}

/**
 * Avatares sobrepostos com a dica de nome ao passar o mouse; cada um abre o perfil da pessoa. Com
 * `maximo`, quem passa dele vira um "+N" no fim, com os nomes na dica. Com `focavel`, a dica do
 * "+N" também abre no toque e no Tab. Dentro de um cartão que é link, use `.link-do-cartao` nele.
 */
export function FilaDeAvatares({
  itens,
  maximo,
  focavel,
}: {
  itens: AvatarNaFila[]
  maximo?: number
  focavel?: boolean
}) {
  const visiveis = itens.slice(0, maximo)
  const resto = itens.slice(visiveis.length)
  const nomesDoResto = resto.map(({ pessoa }) => pessoa.name).join(', ')

  return (
    <span className="at-fila">
      {visiveis.map(({ pessoa, detalhe, mestre, anel }) => (
        <span
          key={pessoa.userId}
          className="at"
          onPointerMove={inclinarDica}
          onPointerLeave={endireitarDica}
        >
          <span className="at-tip" role="tooltip">
            <b>{pessoa.name}</b>
            <i>{detalhe}</i>
          </span>
          <LinkDaPessoa
            nick={pessoa.nick}
            className={cn('at-av', mestre && 'mestre')}
            aria-label={`${pessoa.name}, ${detalhe}`}
            style={anel ? { boxShadow: `0 0 0 2px ${anel}` } : undefined}
          >
            {pessoa.avatarUrl ? (
              <img src={pessoa.avatarUrl} alt="" className="size-full object-cover" />
            ) : (
              iniciais(pessoa.name)
            )}
          </LinkDaPessoa>
        </span>
      ))}
      {resto.length > 0 && (
        <span
          className="at"
          tabIndex={focavel ? 0 : undefined}
          onPointerMove={inclinarDica}
          onPointerLeave={endireitarDica}
        >
          <span className="at-tip at-tip-nomes" role="tooltip">
            <i>{nomesDoResto}</i>
          </span>
          <span className="at-av" aria-label={`Mais ${resto.length}: ${nomesDoResto}`}>
            +{resto.length}
          </span>
        </span>
      )}
    </span>
  )
}
