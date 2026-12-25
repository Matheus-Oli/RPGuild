import { Ellipsis, type LucideIcon } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { MenuSuspenso } from '@/features/fichas/MenuSuspenso'
import type { Criacao } from '@/lib/api/homebrew'
import type { TipoDoSistema } from './tipos'

export interface OpcaoDoCartao {
  rotulo: string
  Icone: LucideIcon
  aoEscolher: () => void
  perigo?: boolean
}

/** Uma criação do homebrew da campanha ou da oficina: o que ela faz, com o menu e o pé de quem a usa. */
export function CartaoDaCriacao({
  criacao: c,
  tipo,
  subtitulo,
  menu = [],
  como: Raiz = 'li',
  children,
}: {
  criacao: Criacao
  tipo: TipoDoSistema
  /** Abaixo do nome (o sistema, o autor). */
  subtitulo?: ReactNode
  menu?: OpcaoDoCartao[]
  como?: 'li' | 'section'
  /** O pé: o estado e os botões. */
  children?: ReactNode
}) {
  const botao = useRef<HTMLButtonElement>(null)
  const [aberto, setAberto] = useState(false)
  const { numeros, texto, detalhes } = tipo.resumir(c)

  /** O item do menu some ao ser escolhido: o foco volta para o ⋯, e o modal o devolve para lá. */
  const escolher = (acao: () => void) => () => {
    setAberto(false)
    botao.current?.focus()
    acao()
  }

  return (
    <Raiz className="hb-cartao">
      <div className="hb-topo">
        <span className="hb-nome">{c.name}</span>
        {menu.length > 0 && (
          <span className="relative flex-none">
            <button
              ref={botao}
              type="button"
              className="fx-mais"
              aria-label={`Opções de ${c.name}`}
              aria-haspopup="menu"
              aria-expanded={aberto}
              onClick={() => setAberto((m) => !m)}
            >
              <Ellipsis aria-hidden="true" size={18} strokeWidth={2} />
            </button>
            <MenuSuspenso
              aberto={aberto}
              onFechar={() => setAberto(false)}
              aDireita
              rotulo={`Opções de ${c.name}`}
            >
              {menu.map(({ rotulo, Icone, aoEscolher, perigo }) => (
                <button
                  key={rotulo}
                  type="button"
                  role="menuitem"
                  className={perigo ? 'perigo' : undefined}
                  onClick={escolher(aoEscolher)}
                >
                  <Icone aria-hidden="true" size={16} strokeWidth={1.8} /> {rotulo}
                </button>
              ))}
            </MenuSuspenso>
          </span>
        )}
      </div>
      {subtitulo && <span className="hb-estado flex-wrap">{subtitulo}</span>}
      {numeros.length > 0 && (
        <span className="mm-ramos">
          {numeros.map((n) => (
            <span key={n} className="hb-numero">
              {n}
            </span>
          ))}
        </span>
      )}
      {texto && <p className="hb-texto">{texto}</p>}
      {detalhes && detalhes.itens.length > 0 && (
        <details className="hb-detalhes">
          <summary>{detalhes.titulo}</summary>
          <dl>
            {detalhes.itens.map((d, i) => (
              <div key={i}>
                <dt>{d.nome}</dt>
                <dd>{d.texto}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      {children && <div className="hb-pe">{children}</div>}
    </Raiz>
  )
}
