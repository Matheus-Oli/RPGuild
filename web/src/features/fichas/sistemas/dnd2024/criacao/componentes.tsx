import { Check, Search, Sparkles } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { AbasDoCard } from '../../../componentes/campos'
import type { Numeros } from '../motor'
import {
  sugestaoDa,
  valoresDa,
  type ComEscolhas,
  type EscolhaAtiva,
  type PassoDaEscolha,
  type RegistrosDasEscolhas,
} from './escolhas'
import { useOpcoesDaEscolha, type ExtrasDasOpcoes, type OpcaoNaTela } from './opcoes'
import type { PropsDoPasso } from './passos'

/** Peças de tela do assistente de criação (visual papiro da ficha). */

/** Texto do catálogo em markdown simples: parágrafos, listas e **negrito**. */
export function TextoDoCatalogo({ texto, className }: { texto?: string; className?: string }) {
  if (!texto) return null
  const blocos = texto.split(/\n{2,}/)
  return (
    <div className={cn('cr-texto', className)}>
      {blocos.map((b, i) => {
        const linhas = b.split('\n')
        if (linhas.every((l) => /^\s*[-*] /.test(l)))
          return (
            <ul key={i}>
              {linhas.map((l, j) => (
                <li key={j}>{comNegrito(l.replace(/^\s*[-*] /, ''))}</li>
              ))}
            </ul>
          )
        return (
          <p key={i}>
            {linhas.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                {comNegrito(l)}
              </span>
            ))}
          </p>
        )
      })}
    </div>
  )
}

function comNegrito(linha: string): ReactNode[] {
  return linha
    .split(/(\*\*[^*]+\*\*|\*[^*]+\*)/)
    .map((parte, i) =>
      parte.startsWith('**') ? (
        <b key={i}>{parte.slice(2, -2)}</b>
      ) : parte.startsWith('*') && parte.length > 2 ? (
        <i key={i}>{parte.slice(1, -1)}</i>
      ) : (
        parte
      ),
    )
}

/** Um bloco recolhível com o nome e o texto completo (características, traços, talentos). */
export function Detalhe({
  titulo,
  resumo,
  texto,
  children,
}: {
  titulo: string
  resumo?: string
  texto?: string
  children?: ReactNode
}) {
  return (
    <details className="cr-det">
      <summary>
        <b>{titulo}</b>
        {resumo && <span className="fx-pq"> · {resumo}</span>}
      </summary>
      <TextoDoCatalogo texto={texto} />
      {children}
    </details>
  )
}

/** Uma seção de um passo, com título pequeno. */
export function Bloco({
  titulo,
  extra,
  children,
}: {
  titulo: string
  extra?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="cr-bloco">
      <div className="cr-bloco-cab">
        <h3>{titulo}</h3>
        {extra}
      </div>
      {children}
    </section>
  )
}

export interface CartaoDeOpcao {
  id: string
  titulo: string
  subtitulo?: string
  selo?: string
}

/** Grade de cartões de escolha única (classes, antecedentes, espécies). */
export function Cartoes({
  itens,
  valor,
  aoEscolher,
  rotulo,
}: {
  itens: CartaoDeOpcao[]
  valor: string | null
  aoEscolher: (id: string) => void
  rotulo: string
}) {
  return (
    <div className="cr-cartoes" role="radiogroup" aria-label={rotulo}>
      {itens.map((i) => (
        <button
          key={i.id}
          type="button"
          role="radio"
          aria-checked={valor === i.id}
          className="cr-cartao"
          onClick={() => aoEscolher(i.id)}
        >
          <span className="cr-cartao-tit">
            {i.titulo}
            {i.selo && <span className="cr-selo">{i.selo}</span>}
          </span>
          {i.subtitulo && <span className="fx-pq">{i.subtitulo}</span>}
        </button>
      ))}
    </div>
  )
}

const ABAS = [
  { id: 'padrao', rotulo: 'Padrão' },
  { id: 'mestre', rotulo: 'Criadas pelo mestre' },
] as const
const ABAS_MASCULINAS = [ABAS[0], { id: 'mestre', rotulo: 'Criados pelo mestre' }] as const

type PropsDosCartoes = Parameters<typeof Cartoes>[0]

/** Os cartões em duas abas: os do livro e as criações do mestre (sem homebrew, só os do livro). */
export function CartoesComAbas({
  itens,
  doMestre,
  mestre,
  nome,
  masculino,
  ...props
}: PropsDosCartoes & {
  /** Sem ela, a campanha não usa homebrew. */
  doMestre: PropsDosCartoes['itens'] | undefined
  /** Quem está criando é o mestre. */
  mestre: boolean
  /** "ocupação", "antecedente". */
  nome: string
  masculino?: boolean
}) {
  const [aba, setAba] = useState<(typeof ABAS)[number]['id']>(
    doMestre?.some((i) => i.id === props.valor) ? 'mestre' : 'padrao',
  )
  if (!doMestre) return <Cartoes {...props} itens={itens} />
  const nenhum = masculino ? 'nenhum' : 'nenhuma'
  return (
    <>
      <AbasDoCard
        rotulo={`De onde vem: ${nome}`}
        opcoes={masculino ? ABAS_MASCULINAS : ABAS}
        valor={aba}
        aoMudar={setAba}
      />
      {aba === 'mestre' && !doMestre.length && (
        <p className="fx-pq">
          {mestre
            ? `Você ainda não criou ${nenhum}. Crie na página da campanha, em Homebrew.`
            : `O mestre ainda não liberou ${nenhum}.`}
        </p>
      )}
      <Cartoes {...props} itens={aba === 'mestre' ? doMestre : itens} />
    </>
  )
}

/** A partir de quantas opções a escolha ganha o campo de busca. */
const OPCOES_PARA_BUSCAR = 8

const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/**
 * O filtro das opções pelo que a pessoa digitou (sem acento, no nome e no resumo). As marcadas
 * continuam sempre visíveis, para dar para desmarcar.
 */
function useBuscaNasOpcoes(opcoes: OpcaoNaTela[], valores: string[], rotulo: string) {
  const [termo, setTermo] = useState('')
  if (opcoes.length <= OPCOES_PARA_BUSCAR) return { campo: null, visiveis: opcoes }
  const t = semAcento(termo.trim())
  const visiveis = t
    ? opcoes.filter(
        (o) => valores.includes(o.valor) || semAcento(`${o.rotulo} ${o.resumo ?? ''}`).includes(t),
      )
    : opcoes
  const campo = (
    <label className="cr-busca">
      <span className="sr-only">Buscar em {rotulo}</span>
      <Search aria-hidden="true" size={16} strokeWidth={1.8} />
      <input
        type="search"
        autoComplete="off"
        placeholder="Buscar…"
        value={termo}
        onChange={(e) => setTermo(e.target.value)}
      />
    </label>
  )
  return { campo, visiveis }
}

/** Nada bate com a busca. */
const SemResultado = () => <p className="fx-pq">Nenhuma opção encontrada.</p>

/** Pílulas de escolha múltipla com limite (perícias, idiomas). */
export function PilulasMultiplas({
  opcoes,
  valores,
  maximo,
  aoMudar,
  rotulo,
}: {
  opcoes: OpcaoNaTela[]
  valores: string[]
  maximo: number
  aoMudar: (valores: string[]) => void
  rotulo: string
}) {
  const cheio = valores.length >= maximo
  const { campo, visiveis } = useBuscaNasOpcoes(opcoes, valores, rotulo)
  return (
    <>
      {campo}
      {visiveis.length === 0 && <SemResultado />}
      <div className="bj-chips" role="group" aria-label={rotulo}>
        {visiveis.map((o) => {
          const marcada = valores.includes(o.valor)
          return (
            <button
              key={o.valor}
              type="button"
              className="bj-chip"
              aria-pressed={marcada}
              title={[o.resumo, o.aviso].filter(Boolean).join(' · ') || undefined}
              disabled={!marcada && cheio && maximo > 1}
              onClick={() =>
                aoMudar(
                  marcada
                    ? valores.filter((v) => v !== o.valor)
                    : maximo === 1
                      ? [o.valor]
                      : [...valores, o.valor],
                )
              }
            >
              {o.rotulo}
            </button>
          )
        })}
      </div>
    </>
  )
}

/** Lista de escolha com o resumo de cada opção (magias, talentos, invocações). */
function ListaDeOpcoes({
  opcoes,
  valores,
  maximo,
  aoMudar,
  rotulo,
}: {
  opcoes: OpcaoNaTela[]
  valores: string[]
  maximo: number
  aoMudar: (valores: string[]) => void
  rotulo: string
}) {
  const cheio = valores.length >= maximo
  const { campo, visiveis } = useBuscaNasOpcoes(opcoes, valores, rotulo)
  return (
    <>
      {campo}
      {visiveis.length === 0 && <SemResultado />}
      <ul className="cr-lista" aria-label={rotulo}>
        {visiveis.map((o) => {
          const marcada = valores.includes(o.valor)
          return (
            <li key={o.valor}>
              <button
                type="button"
                className="cr-linha"
                aria-pressed={marcada}
                disabled={!marcada && cheio && maximo > 1}
                onClick={() =>
                  aoMudar(
                    marcada
                      ? valores.filter((v) => v !== o.valor)
                      : maximo === 1
                        ? [o.valor]
                        : [...valores, o.valor],
                  )
                }
              >
                <span className="cr-marca" aria-hidden="true">
                  {marcada && <Check size={14} strokeWidth={2.4} />}
                </span>
                <span className="cr-linha-txt">
                  <b>{o.rotulo}</b>
                  {o.resumo && <span className="fx-pq">{o.resumo}</span>}
                  {o.aviso && <span className="fx-pq text-vinho">{o.aviso}</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

/** Quantas faltam: "Escolha 2" / "1 de 2" / "Completo". */
export function Contagem({ feitas, total }: { feitas: number; total: number }) {
  return (
    <span className={cn('cr-conta', feitas === total && 'ok')}>
      {feitas === total ? 'Completo' : `${feitas} de ${total}`}
    </span>
  )
}

/**
 * Uma escolha do registro na tela: o rótulo, quem dá, as opções e a sugestão do livro. Ao
 * carregar as opções, tira o que deixou de valer (ex.: especialização numa perícia que saiu).
 */
export function EscolhaNaTela({
  ativa,
  estado,
  regs,
  numeros,
  aoMudar,
  excluir,
  extras,
}: {
  ativa: EscolhaAtiva
  estado: ComEscolhas
  regs: RegistrosDasEscolhas
  numeros: Numeros | undefined
  aoMudar: (chave: string, valores: string[]) => void
  excluir?: string[]
  extras?: ExtrasDasOpcoes
}) {
  const opcoes = useOpcoesDaEscolha(ativa, estado, regs, numeros, excluir, extras)
  const valores = valoresDa(estado, ativa)
  const { chave, quantidade } = ativa

  useEffect(() => {
    if (!opcoes || ativa.fixo) return
    const validos = valores.filter((v) => opcoes.some((o) => o.valor === v)).slice(0, quantidade)
    if (validos.length !== valores.length) aoMudar(chave, validos)
  }, [opcoes, valores, quantidade, chave, aoMudar, ativa.fixo])

  const sugestao = sugestaoDa(ativa).filter((s) => opcoes?.some((o) => o.valor === s))
  const detalhada =
    ['spell', 'feat'].includes(ativa.escolha.kind) ||
    (opcoes ?? []).some((o) => (o.resumo || o.aviso) && ativa.escolha.kind === 'option')

  if (ativa.fixo) {
    const nomes = ativa.fixo.map((v) => opcoes?.find((o) => o.valor === v)?.rotulo ?? v)
    return (
      <div className="cr-escolha">
        <div className="cr-escolha-cab">
          <span className="lb">{ativa.escolha.label}</span>
          <span className="fx-pq">{ativa.dono}</span>
        </div>
        <p className="cr-fixo">{nomes.join(', ')} (definido pelo antecedente)</p>
      </div>
    )
  }

  return (
    <div className="cr-escolha">
      <div className="cr-escolha-cab">
        <span className="lb">{ativa.escolha.label}</span>
        <span className="fx-pq">{ativa.dono}</span>
        <Contagem feitas={valores.length} total={quantidade} />
        {sugestao.length > 0 && (
          <button
            type="button"
            className="bj-link cr-sugestao"
            onClick={() => aoMudar(chave, sugestao.slice(0, quantidade))}
          >
            <Sparkles aria-hidden="true" size={14} strokeWidth={1.8} /> Sugestão do livro
          </button>
        )}
      </div>
      {!opcoes ? (
        <p className="fx-pq">Carregando opções…</p>
      ) : opcoes.length === 0 ? (
        <p className="fx-pq">Nenhuma opção disponível ainda.</p>
      ) : detalhada ? (
        <ListaDeOpcoes
          opcoes={opcoes}
          valores={valores}
          maximo={quantidade}
          aoMudar={(v) => aoMudar(chave, v)}
          rotulo={ativa.escolha.label}
        />
      ) : (
        <PilulasMultiplas
          opcoes={opcoes}
          valores={valores}
          maximo={quantidade}
          aoMudar={(v) => aoMudar(chave, v)}
          rotulo={ativa.escolha.label}
        />
      )}
    </div>
  )
}

/** As escolhas de um passo (ou só as de um dono, pelo começo da chave). */
export function EscolhasDoPasso({
  p,
  passo,
  prefixos,
}: {
  p: PropsDoPasso
  passo: PassoDaEscolha
  prefixos?: string[]
}) {
  const ativas = p.ativas.filter(
    (a) =>
      a.passo === passo &&
      a.escolha.kind !== 'subspecies' &&
      (!prefixos || prefixos.some((x) => a.prefixo === x)),
  )
  const talentoDeOrigem = p.regs.antecedente?.data.feat?.slug
  return ativas.map((a) => (
    <EscolhaNaTela
      key={a.chave}
      ativa={a}
      estado={p.estado}
      regs={p.regs}
      numeros={p.numeros?.doCatalogo ? p.numeros : undefined}
      aoMudar={p.mudarEscolha}
      excluir={a.escolha.kind === 'feat' && talentoDeOrigem ? [talentoDeOrigem] : undefined}
    />
  ))
}
