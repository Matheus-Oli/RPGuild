import { Ellipsis, type LucideIcon } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { MenuSuspenso } from '@/features/fichas/MenuSuspenso'
import type { Criacao } from '@/lib/api/homebrew'
import { cn } from '@/lib/utils'
import type { Resumo, TipoDoSistema } from './tipos'

export interface OpcaoDoCartao {
  rotulo: string
  Icone: LucideIcon
  aoEscolher: () => void
  perigo?: boolean
}

/**
 * `cartao`: tudo no cartão, com os poderes fechados. `abrir`: o texto cortado em poucas linhas, e o
 * cartão abre a criação inteira numa janela. `inteira`: tudo à vista.
 */
type ComoVer = 'cartao' | 'abrir' | 'inteira'

function Lista({ itens }: { itens: { nome: string; texto: string }[] }) {
  return (
    <dl>
      {itens.map((d, i) => (
        <div key={i}>
          <dt>{d.nome}</dt>
          <dd>{d.texto}</dd>
        </div>
      ))}
    </dl>
  )
}

/** O que a criação faz, sem o nome nem o cartão em volta. */
export function ConteudoDaCriacao({ resumo, ver }: { resumo: Resumo; ver: ComoVer }) {
  const { numeros, texto, mais = [], detalhes } = resumo
  const temDetalhes = detalhes && detalhes.itens.length > 0
  return (
    <>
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
      {ver === 'inteira' && mais.length > 0 && (
        <div className="hb-detalhes">
          <Lista itens={mais} />
        </div>
      )}
      {temDetalhes && ver === 'cartao' && (
        <details className="hb-detalhes">
          <summary>{detalhes.titulo}</summary>
          <Lista itens={detalhes.itens} />
        </details>
      )}
      {temDetalhes && ver === 'abrir' && <span className="hb-estado">{detalhes.titulo}</span>}
      {temDetalhes && ver === 'inteira' && (
        <section className="hb-detalhes">
          <h3 className="m-0 font-cinzel text-[17px] leading-6 font-bold">{detalhes.titulo}</h3>
          <Lista itens={detalhes.itens} />
        </section>
      )}
    </>
  )
}

/** Uma criação do homebrew da campanha ou da oficina: o que ela faz, com o menu e o pé de quem a usa. */
export function CartaoDaCriacao({
  criacao: c,
  tipo,
  subtitulo,
  menu = [],
  como: Raiz = 'li',
  ver = 'cartao',
  children,
}: {
  criacao: Criacao
  tipo: TipoDoSistema
  /** Abaixo do nome (o sistema, o autor). */
  subtitulo?: ReactNode
  menu?: OpcaoDoCartao[]
  como?: 'li' | 'section'
  ver?: ComoVer
  /** O pé: o estado e os botões. */
  children?: ReactNode
}) {
  const botao = useRef<HTMLButtonElement>(null)
  const [aberto, setAberto] = useState(false)
  const [inteira, setInteira] = useState(false)
  const id = useId()
  const resumo = tipo.resumir(c)

  /** O item do menu some ao ser escolhido: o foco volta para o ⋯, e o modal o devolve para lá. */
  const escolher = (acao: () => void) => () => {
    setAberto(false)
    botao.current?.focus()
    acao()
  }

  return (
    <Raiz className={cn('hb-cartao', ver === 'abrir' && 'hb-abrivel')}>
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
      <ConteudoDaCriacao resumo={resumo} ver={ver} />
      {ver === 'abrir' && (
        <button
          type="button"
          className="hb-abrir"
          aria-haspopup="dialog"
          aria-label={`Ver detalhes de ${c.name}`}
          onClick={() => setInteira(true)}
        >
          Ver detalhes
        </button>
      )}
      {children && <div className="hb-pe">{children}</div>}
      {inteira && (
        <Modal
          aberto
          onFechar={() => setInteira(false)}
          rotuloId={`${id}-t`}
          className="max-w-[620px]"
        >
          <AreaDeRolagem>
            <div className="relative flex flex-col gap-3.5 p-7 max-lg:p-5">
              <FecharModal onClick={() => setInteira(false)} className="top-4 right-4" />
              <h2
                id={`${id}-t`}
                className="m-0 pr-10 font-cinzel text-[21px] leading-7 font-bold [overflow-wrap:anywhere]"
              >
                {c.name}
              </h2>
              {subtitulo && <span className="hb-estado flex-wrap">{subtitulo}</span>}
              <ConteudoDaCriacao resumo={resumo} ver="inteira" />
              {children && <div className="hb-pe">{children}</div>}
            </div>
          </AreaDeRolagem>
        </Modal>
      )}
    </Raiz>
  )
}
