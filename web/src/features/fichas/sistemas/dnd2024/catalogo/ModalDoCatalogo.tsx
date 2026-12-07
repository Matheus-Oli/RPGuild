import { ArrowLeft } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import {
  useListagemDoConteudo,
  useRegistroDoConteudo,
  type FiltrosDaListagem,
  type ItemDaListagem,
  type Ref,
  type RegistroDoConteudo,
  type TipoDoConteudo,
} from '@/lib/api/conteudo'
import { useTextoQueCabe } from '../../../componentes/useTextoQueCabe'
import { SISTEMA } from '../criacao/catalogo'
import { DescricaoDoCatalogo } from './DescricaoDoCatalogo'
import { FILTROS, NOME_DO_TIPO } from './filtros'

/**
 * "Do catálogo": um modal só para itens, magias, características, talentos e criaturas. Busca
 * por nome (o servidor ignora acento), filtros do tipo (os da API), Legacy junto com o 2024 (com
 * selo e um filtro para ocultar), a lista com nome e resumo e o detalhe com a descrição completa.
 */

export interface PropsDoModalDoCatalogo {
  aberto: boolean
  onFechar: () => void
  titulo: string
  /** Os tipos que dá para adicionar aqui (mais de um: abas no topo). */
  tipos: TipoDoConteudo[]
  /** Aviso na linha e no detalhe (talento com pré-requisito não cumprido). Não bloqueia. */
  aviso?: (item: ItemDaListagem) => string | null
  /** Por que não dá para adicionar (já está na ficha), ou null. */
  bloqueio?: (item: ItemDaListagem) => string | null
  /** Campos ao lado do botão de adicionar (quantidade, onde guardar). */
  extras?: (registro: RegistroDoConteudo) => ReactNode
  aoAdicionar: (registro: RegistroDoConteudo) => void
}

export function ModalDoCatalogo(props: PropsDoModalDoCatalogo) {
  // Montado só aberto: busca, filtros e seleção começam do zero a cada vez.
  return (
    <Modal
      aberto={props.aberto}
      onFechar={props.onFechar}
      rotuloId="ct-tit"
      className="ed-card ct-card"
    >
      {props.aberto && <Conteudo {...props} />}
    </Modal>
  )
}

const refDoItem = (i: ItemDaListagem): Ref => ({ type: i.type, slug: i.slug, origin: i.origin })

function SeloLegacy() {
  return <span className="cr-selo ct-legacy">Legacy</span>
}

function Conteudo({
  onFechar,
  titulo,
  tipos,
  aviso,
  bloqueio,
  extras,
  aoAdicionar,
}: PropsDoModalDoCatalogo) {
  const [tipo, setTipo] = useState(tipos[0])
  const [busca, setBusca] = useState('')
  const [q, setQ] = useState('')
  const [filtros, setFiltros] = useState<Record<string, string>>({})
  const [comLegacy, setComLegacy] = useState(true)
  const [selecionado, setSelecionado] = useState<ItemDaListagem | null>(null)
  const [adicionado, setAdicionado] = useState<string | null>(null)
  const fecharRef = useTextoQueCabe<HTMLButtonElement>()
  const adicionarRef = useTextoQueCabe<HTMLButtonElement>()

  // A busca só vai para a API depois de uma pausa na digitação (e com 2 letras ou mais).
  useEffect(() => {
    const t = window.setTimeout(() => setQ(busca.trim().length >= 2 ? busca.trim() : ''), 250)
    return () => window.clearTimeout(t)
  }, [busca])

  const deste = FILTROS[tipo] ?? []
  const consulta: FiltrosDaListagem = {
    ...filtros,
    q: q || undefined,
    origin: comLegacy ? undefined : '2024',
  }
  const lista = useListagemDoConteudo(SISTEMA, tipo, consulta)
  const classes = useListagemDoConteudo(
    SISTEMA,
    'class',
    { origin: '2024' },
    deste.some((f) => f.opcoes === 'classes'),
  )
  const detalhe = useRegistroDoConteudo(SISTEMA, selecionado ? refDoItem(selecionado) : null)
  const registro = selecionado && detalhe.data ? detalhe.data : null

  const trocarTipo = (t: TipoDoConteudo) => {
    setTipo(t)
    setFiltros({})
    setSelecionado(null)
  }

  const motivo = selecionado ? (bloqueio?.(selecionado) ?? null) : null
  const avisoDoSelecionado = selecionado ? (aviso?.(selecionado) ?? null) : null

  return (
    <>
      <div className="ed-cab">
        <h2 id="ct-tit">{titulo}</h2>
        <FecharModal onClick={onFechar} className="static" />
      </div>
      <div className="ct-corpo" data-detalhe={selecionado ? 'sim' : undefined}>
        <div className="ct-lado">
          {tipos.length > 1 && (
            <div className="bj-chips" role="group" aria-label="O que adicionar">
              {tipos.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="bj-chip"
                  aria-pressed={tipo === t}
                  onClick={() => trocarTipo(t)}
                >
                  {NOME_DO_TIPO[t] ?? t}
                </button>
              ))}
            </div>
          )}
          <label className="ed-campo">
            <span className="lb">Buscar</span>
            <input
              data-autofoco
              type="search"
              value={busca}
              placeholder="Nome em português ou em inglês"
              autoComplete="off"
              onChange={(e) => setBusca(e.target.value)}
            />
          </label>
          <div className="ct-filtros">
            {deste.map((f) => (
              <label key={f.chave} className="ct-filtro">
                <span className="lb">{f.rotulo}</span>
                <select
                  className="ed"
                  value={filtros[f.chave] ?? ''}
                  onChange={(e) => {
                    setFiltros({ ...filtros, [f.chave]: e.target.value })
                    setSelecionado(null)
                  }}
                >
                  <option value="">Todos</option>
                  {(f.opcoes === 'classes'
                    ? (classes.data ?? []).map((c) => ({ valor: c.slug, rotulo: c.name }))
                    : f.opcoes
                  ).map((o) => (
                    <option key={o.valor} value={o.valor}>
                      {o.rotulo}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <label className="ct-legacy-filtro">
              <input
                type="checkbox"
                checked={comLegacy}
                onChange={(e) => {
                  setComLegacy(e.target.checked)
                  setSelecionado(null)
                }}
              />
              Mostrar Legacy (SRD 5.1)
            </label>
          </div>
          {lista.isError ? (
            <p className="iv-vazio">
              Não deu para carregar o catálogo. Tente de novo em instantes.
            </p>
          ) : !lista.data ? (
            <p className="iv-vazio">Carregando…</p>
          ) : !lista.data.length ? (
            <p className="iv-vazio">Nada encontrado com essa busca e esses filtros.</p>
          ) : (
            <ul className="cr-lista ct-lista">
              {lista.data.map((i) => {
                const a = aviso?.(i)
                const b = bloqueio?.(i)
                const atual = selecionado?.slug === i.slug && selecionado.origin === i.origin
                return (
                  <li key={`${i.origin}/${i.slug}`}>
                    <button
                      type="button"
                      className="cr-linha"
                      aria-pressed={atual}
                      onClick={() => {
                        setSelecionado(i)
                        setAdicionado(null)
                      }}
                    >
                      <span className="cr-linha-txt">
                        <span>
                          <b>{i.name}</b>
                          {i.origin === 'legacy' && <SeloLegacy />}
                          {b && <span className="fx-pq"> · {b}</span>}
                        </span>
                        {i.summary && <span className="fx-pq">{i.summary}</span>}
                        {a && <span className="fx-pq text-vinho">{a}</span>}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        <div className="ct-lado ct-detalhe">
          {selecionado ? (
            <>
              <button
                type="button"
                className="bj-link ct-voltar"
                onClick={() => setSelecionado(null)}
              >
                <ArrowLeft aria-hidden="true" size={14} /> Voltar à lista
              </button>
              <h3 className="ct-det-tit">
                {selecionado.name}
                {selecionado.origin === 'legacy' && <SeloLegacy />}
              </h3>
              {selecionado.originalName && (
                <span className="fx-pq" lang="en">
                  {selecionado.originalName}
                </span>
              )}
              {selecionado.summary && <p className="ct-resumo">{selecionado.summary}</p>}
              {avisoDoSelecionado && (
                <p className="fx-pq text-vinho" role="status">
                  {avisoDoSelecionado}
                </p>
              )}
              {detalhe.isError ? (
                <p className="iv-vazio">Não deu para carregar a descrição.</p>
              ) : !registro ? (
                <p className="iv-vazio">Carregando…</p>
              ) : (
                <DescricaoDoCatalogo texto={registro.data.description} />
              )}
            </>
          ) : (
            <p className="iv-vazio">Escolha um item da lista para ver a descrição completa.</p>
          )}
        </div>
      </div>
      <div className="ed-pe ct-pe">
        <p className="ct-creditos">
          Conteúdo do SRD 5.2.1 / SRD 5.1 (CC-BY 4.0).{' '}
          <Link to="/creditos" target="_blank" className="bj-link">
            Ver Créditos
          </Link>
          .
        </p>
        {adicionado && (
          <p className="fx-pq ct-ok" role="status">
            Adicionado à ficha: {adicionado}.
          </p>
        )}
        {registro && extras?.(registro)}
        <div className="ct-botoes">
          <Button ref={fecharRef} type="button" size="linha" onClick={onFechar}>
            FECHAR
          </Button>
          <Button
            ref={adicionarRef}
            type="button"
            size="linha"
            disabled={!registro || !!motivo}
            title={motivo ?? undefined}
            onClick={() => {
              if (!registro) return
              aoAdicionar(registro)
              setAdicionado(registro.name)
            }}
          >
            ADICIONAR
          </Button>
        </div>
      </div>
    </>
  )
}
