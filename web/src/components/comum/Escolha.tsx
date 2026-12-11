import { Check, ChevronDown, Search } from 'lucide-react'
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

export interface OpcaoDaEscolha {
  valor: string
  rotulo: string
  /** Agrupa as opções na lista longa (o título do grupo aparece acima delas). */
  grupo?: string
  /** Texto menor ao lado do rótulo, só na lista longa ("rara", "Legacy"). */
  detalhe?: string
  desligada?: boolean
}

interface EscolhaProps {
  opcoes: OpcaoDaEscolha[]
  /** O valor escolhido; `''` é "nada escolhido" (ou a opção `vazia`, quando houver). */
  valor: string
  aoMudar: (valor: string) => void
  /** Nome da escolha para leitores de tela (o rótulo visível fica com quem usa). */
  rotulo: string
  /** Uma opção de verdade com o valor `''` ("Nenhuma", "Todos", "Sem tendência"). */
  vazia?: string
  /** Texto do botão da lista longa enquanto nada foi escolhido ("Escolha…"). */
  placeholder?: string
  /** Lista de ação ("Adicionar arma do livro…"): escolher chama `aoMudar` e o botão volta ao texto. */
  acao?: boolean
  desligada?: boolean
  invalida?: boolean
  /** Nos botões: clicar no escolhido desmarca (volta a `''`). */
  desmarcavel?: boolean
  /** Botões menores, para os cards da ficha. */
  compacta?: boolean
  /** Força o formato; sem ele, até `LIMITE_DE_BOTOES` opções viram botões e mais que isso, lista. */
  formato?: 'botoes' | 'lista'
  id?: string
  className?: string
}

/** Até quantas opções a escolha aparece como botões lado a lado. */
export const LIMITE_DE_BOTOES = 8

const normalizar = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/**
 * A escolha do site, no lugar da caixa de seleção do navegador: listas curtas viram botões (pílulas)
 * lado a lado e as longas abrem uma lista no visual papiro, com busca.
 */
export function Escolha(props: EscolhaProps) {
  const total = props.opcoes.length + (props.vazia ? 1 : 0)
  const formato = props.formato ?? (total <= LIMITE_DE_BOTOES && !props.acao ? 'botoes' : 'lista')
  return formato === 'botoes' ? <Botoes {...props} /> : <Lista {...props} />
}

function Botoes({
  opcoes,
  valor,
  aoMudar,
  rotulo,
  vazia,
  desligada,
  invalida,
  desmarcavel,
  compacta,
  id,
  className,
}: EscolhaProps) {
  const todas = vazia ? [{ valor: '', rotulo: vazia }, ...opcoes] : opcoes
  return (
    <div
      id={id}
      role="radiogroup"
      aria-label={rotulo}
      aria-invalid={invalida || undefined}
      aria-disabled={desligada || undefined}
      className={cn('esc-botoes', compacta && 'esc-compacta', className)}
    >
      {todas.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={valor === o.valor}
          disabled={desligada || ('desligada' in o && o.desligada)}
          className="esc-botao"
          title={desmarcavel && valor === o.valor ? 'Clique de novo para desmarcar' : undefined}
          onClick={() => {
            if (valor !== o.valor) aoMudar(o.valor)
            else if (desmarcavel && o.valor !== '') aoMudar('')
          }}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}

interface Posicao {
  top: number
  left: number
  width: number
  maxHeight: number
  acima: boolean
}

function Lista({
  opcoes,
  valor,
  aoMudar,
  rotulo,
  vazia,
  placeholder = 'Escolha…',
  acao,
  desligada,
  invalida,
  compacta,
  id,
  className,
}: EscolhaProps) {
  const [aberta, setAberta] = useState(false)
  const [busca, setBusca] = useState('')
  const [ativo, setAtivo] = useState(0)
  const [pos, setPos] = useState<Posicao | null>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const painel = useRef<HTMLDivElement>(null)
  const listaId = useId()

  const todas = useMemo(
    () => (vazia ? [{ valor: '', rotulo: vazia }, ...opcoes] : opcoes) as OpcaoDaEscolha[],
    [opcoes, vazia],
  )
  const visiveis = useMemo(() => {
    const termo = normalizar(busca.trim())
    return termo ? todas.filter((o) => normalizar(o.rotulo).includes(termo)) : todas
  }, [todas, busca])

  const escolhida = acao ? undefined : todas.find((o) => o.valor === valor)
  const texto = escolhida?.rotulo ?? placeholder

  // Ao abrir, destaca a escolhida (a lista rola até ela).
  const abrir = () => {
    setAtivo(Math.max(0, acao ? 0 : todas.findIndex((o) => o.valor === valor)))
    setAberta(true)
  }

  const fechar = (devolverFoco = true) => {
    setAberta(false)
    setBusca('')
    if (devolverFoco) botao.current?.focus({ preventScroll: true })
  }

  const escolher = (o: OpcaoDaEscolha) => {
    if (o.desligada) return
    fechar()
    if (acao || o.valor !== valor) aoMudar(o.valor)
  }

  // Abre abaixo do botão (ou acima, se não couber), presa à tela: funciona dentro de modais e cards.
  useLayoutEffect(() => {
    if (!aberta) return
    const medir = () => {
      const r = botao.current?.getBoundingClientRect()
      if (!r) return
      const margem = 8
      const abaixo = window.innerHeight - r.bottom - margem
      const acima = r.top - margem
      const emCima = abaixo < 240 && acima > abaixo
      setPos({
        top: emCima ? r.top - 4 : r.bottom + 4,
        left: Math.min(r.left, window.innerWidth - Math.max(r.width, 260) - margem),
        width: Math.max(r.width, 260),
        maxHeight: Math.min(360, emCima ? acima : abaixo),
        acima: emCima,
      })
    }
    medir()
    window.addEventListener('resize', medir)
    window.addEventListener('scroll', medir, true)
    return () => {
      window.removeEventListener('resize', medir)
      window.removeEventListener('scroll', medir, true)
    }
  }, [aberta])

  // Clique fora fecha.
  useEffect(() => {
    if (!aberta) return
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node
      if (painel.current?.contains(alvo) || botao.current?.contains(alvo)) return
      setAberta(false)
      setBusca('')
    }
    document.addEventListener('pointerdown', fora)
    return () => document.removeEventListener('pointerdown', fora)
  }, [aberta])

  useEffect(() => {
    if (!aberta) return
    painel.current
      ?.querySelector<HTMLElement>(`[data-indice="${ativo}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [ativo, aberta])

  const mover = (passo: number) => {
    if (!visiveis.length) return
    let i = ativo
    for (let n = 0; n < visiveis.length; n++) {
      i = (i + passo + visiveis.length) % visiveis.length
      if (!visiveis[i].desligada) break
    }
    setAtivo(i)
  }

  const teclaNaBusca = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      mover(1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      mover(-1)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const o = visiveis[ativo]
      if (o) escolher(o)
    } else if (e.key === 'Escape') {
      // Só fecha a lista: o modal ou a bandeja por baixo continuam abertos.
      e.preventDefault()
      e.stopPropagation()
      e.nativeEvent.stopImmediatePropagation()
      fechar()
    } else if (e.key === 'Tab') {
      fechar(false)
    }
  }

  return (
    <>
      <button
        ref={botao}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={aberta}
        aria-controls={aberta ? listaId : undefined}
        aria-label={`${rotulo}: ${texto}`}
        aria-invalid={invalida || undefined}
        disabled={desligada}
        className={cn(
          'esc-gatilho',
          compacta && 'esc-compacta',
          !escolhida && 'esc-vazio',
          className,
        )}
        onClick={() => (aberta ? fechar() : abrir())}
        onKeyDown={(e) => {
          if (!aberta && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault()
            abrir()
          }
        }}
      >
        <span className="esc-gatilho-txt">{texto}</span>
        <ChevronDown aria-hidden="true" size={16} strokeWidth={1.8} />
      </button>
      {aberta &&
        pos &&
        createPortal(
          <div
            ref={painel}
            className="esc-painel"
            style={{
              top: pos.top,
              left: pos.left,
              width: pos.width,
              maxHeight: pos.maxHeight,
              transform: pos.acima ? 'translateY(-100%)' : undefined,
            }}
          >
            <label className="esc-busca">
              <Search aria-hidden="true" size={15} strokeWidth={1.8} />
              <input
                autoFocus
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls={listaId}
                aria-activedescendant={visiveis[ativo] ? `${listaId}-${ativo}` : undefined}
                aria-label={`Buscar em ${rotulo}`}
                placeholder="Buscar…"
                autoComplete="off"
                value={busca}
                onChange={(e) => {
                  setBusca(e.target.value)
                  setAtivo(0)
                }}
                onKeyDown={teclaNaBusca}
              />
            </label>
            <ul id={listaId} role="listbox" aria-label={rotulo} className="esc-lista">
              {visiveis.length === 0 && <li className="esc-nada">Nada encontrado.</li>}
              {visiveis.map((o, i) => {
                const titulo = o.grupo && o.grupo !== visiveis[i - 1]?.grupo ? o.grupo : null
                const marcada = !acao && o.valor === valor
                return (
                  <li key={`${o.grupo ?? ''}:${o.valor}`} role="presentation">
                    {titulo && <span className="esc-grupo">{titulo}</span>}
                    <div
                      id={`${listaId}-${i}`}
                      role="option"
                      data-indice={i}
                      aria-selected={marcada}
                      aria-disabled={o.desligada || undefined}
                      className={cn('esc-opcao', i === ativo && 'esc-ativa')}
                      onPointerMove={() => i !== ativo && !o.desligada && setAtivo(i)}
                      onClick={() => escolher(o)}
                    >
                      <span>
                        {o.rotulo}
                        {o.detalhe && <small> {o.detalhe}</small>}
                      </span>
                      {marcada && <Check aria-hidden="true" size={15} strokeWidth={2} />}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>,
          document.body,
        )}
    </>
  )
}
