import { useEffect, useState } from 'react'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { Ref, RegistroDoConteudo } from '@/lib/api/conteudo'
import { useItensDaCampanha, type ItemDaCampanha } from '@/lib/api/itensDaCampanha'
import {
  AbasDoCard,
  BotaoAdicionar,
  CampoDeTexto,
  CampoNumerico,
} from '../../../componentes/campos'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { EdicaoDoMestre } from '../../../componentes/EdicaoDoMestre'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { useTextoQueCabe } from '../../../componentes/useTextoQueCabe'
import { MAXIMO_DE_SINTONIZADOS, pesoEmKg, sintonizados } from '../calculos'
import { ModalDoCatalogo } from '../catalogo/ModalDoCatalogo'
import { NomeDoCatalogo } from '../catalogo/NomeDoCatalogo'
import { useRegistros, useRegistrosDoTipo } from '../criacao/catalogo'
import type { DadosDnd2024, ItemDoInventario } from '../dados'
import { cargaDaFicha, lerRef, nomeDoItem, pesoDoItem } from '../motor'
import { useCatalogo, useDnd, useNumeros } from '../useDnd'
import { DicaDoNumero } from './DicaDoNumero'
import { Escolha } from '@/components/comum/Escolha'

type Onde = 'equipment' | 'backpack'

/** "Carga 12,5 kg", no cabeçalho do card; com o catálogo, "de 112,5 kg" (a capacidade, 12.10). */
export function CargaNoCabecalho() {
  const { dados } = useDnd()
  const n = useNumeros()
  const total = cargaDaFicha(dados, useCatalogo())
  const { capacidade } = n.carga
  const acima = n.doCatalogo && total > capacidade.valor
  return (
    <span className={acima ? 'fb-dica text-vinho num' : 'fb-dica num'}>
      Carga <b>{pesoEmKg(total)}</b>
      {n.doCatalogo && <> de {pesoEmKg(capacidade.valor)}</>} kg
      <DicaDoNumero numeros={n} nome="Capacidade" numero={capacidade} unidade=" kg" />
    </span>
  )
}

/** Peso de uma unidade: até duas casas abaixo de 1 kg (uma flecha pesa 0,03 kg). */
const pesoCurto = (kg: number) =>
  kg > 0 && kg < 1 ? String(Math.round(kg * 100) / 100).replace('.', ',') : pesoEmKg(kg)

function Lista({ onde, titulo }: { onde: Onde; titulo: string }) {
  const { dados, mudarDados } = useDnd()
  const cat = useCatalogo()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState(false)
  const itens = dados.inventory[onde]
  const lotado = sintonizados(dados) >= MAXIMO_DE_SINTONIZADOS
  return (
    <>
      <div className="fx-item fx-item-cab lb">
        <span>{titulo}</span>
        <span>Qtd.</span>
        <span>Peso</span>
        <span />
      </div>
      <ListaEditavel
        itens={itens}
        aoMudar={(f) => mudarDados((d) => ({ inventory: { [onde]: f(d.inventory[onde]) } }))}
        nome={(i) => nomeDoItem(i, cat)}
        vazio={<p className="fx-pq">Vazio.</p>}
      >
        {(it, { mudar, remover }) => {
          // Com `ref`, nome e peso vêm do catálogo; quantidade, equipado e sintonizado, da ficha.
          const nome = nomeDoItem(it, cat)
          return (
            <div className="fx-item num">
              <span className="fx-item-nome">
                {it.ref ? (
                  <NomeDoCatalogo
                    refDoCatalogo={it.ref}
                    nome={nome}
                    naoEncontrado={
                      lerRef(cat, it.ref, it.ref.type === 'magicItem' ? 'magicItem' : 'equipment')
                        .naoEncontrado
                    }
                  />
                ) : (
                  <>
                    <CampoDeTexto
                      rotulo="Item"
                      placeholder="Item"
                      title={it.notes || undefined}
                      valor={it.name}
                      aoMudar={(name) => mudar({ name })}
                    />
                    {!it.fromGm && (
                      <span className="fx-tag pers" title="Criado por você">
                        pers.
                      </span>
                    )}
                  </>
                )}
                {it.fromGm && (
                  <span className="fx-tag mestre" title="Dado pelo mestre">
                    mestre
                  </span>
                )}
                <button
                  type="button"
                  className="mg-conc"
                  aria-pressed={it.equipped}
                  title={it.equipped ? 'Equipado' : 'Não equipado'}
                  aria-label={it.equipped ? `Desequipar ${nome}` : `Equipar ${nome}`}
                  disabled={!editavel}
                  onClick={() => mudar({ equipped: !it.equipped })}
                >
                  E
                </button>
                <button
                  type="button"
                  className="mg-conc"
                  aria-pressed={it.attuned}
                  title={it.attuned ? 'Sintonizado' : 'Não sintonizado'}
                  aria-label={it.attuned ? `Dessintonizar ${nome}` : `Sintonizar ${nome}`}
                  disabled={!editavel}
                  onClick={() => {
                    // No máximo 3 sintonizados: o 4º é bloqueado com o aviso.
                    if (!it.attuned && lotado) {
                      setAviso(true)
                      return
                    }
                    setAviso(false)
                    mudar({ attuned: !it.attuned })
                  }}
                >
                  S
                </button>
              </span>
              <CampoNumerico
                className="fx-q"
                rotulo={`Quantidade de ${nome}`}
                valor={it.qty}
                min={0}
                max={99999}
                aoMudar={(qty) => mudar({ qty })}
              />
              {it.ref ? (
                <span className="fx-p ct-peso" title="Peso de uma unidade, do catálogo">
                  {pesoCurto(pesoDoItem(it, cat))}
                </span>
              ) : (
                <CampoNumerico
                  className="fx-p"
                  decimal
                  rotulo={`Peso de ${nome}, em kg`}
                  valor={it.weight}
                  min={0}
                  max={99999}
                  aoMudar={(weight) => mudar({ weight })}
                />
              )}
              <BotaoRemover nome={nome} onClick={remover} />
            </div>
          )
        }}
      </ListaEditavel>
      {aviso && lotado && (
        <p className="fx-pq text-vinho" role="alert">
          Já há {MAXIMO_DE_SINTONIZADOS} itens sintonizados, o máximo. Dessintonize um antes.
        </p>
      )}
    </>
  )
}

// Os itens do livro entram pelo "Do catálogo" (ModalDoCatalogo).
const ABAS = [
  { id: 'pers', rotulo: 'Personalizado' },
  { id: 'mestre', rotulo: 'Do mestre' },
] as const

const vazio = { name: '', qty: '1', weight: '', notes: '' }

/** "Adicionar item": o Personalizado e os itens que o mestre deixou na campanha (os do livro, pelo "Do catálogo"). */
function ModalAdicionarItem({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const { mudarDados, ficha } = useDnd()
  const [aba, setAba] = useState<(typeof ABAS)[number]['id']>('pers')
  const [form, setForm] = useState(vazio)
  const [onde, setOnde] = useState<Onde>('backpack')
  const cancelarRef = useTextoQueCabe<HTMLButtonElement>()
  const adicionarRef = useTextoQueCabe<HTMLButtonElement>()

  const fechar = () => {
    setForm(vazio)
    onFechar()
  }

  const adicionar = () => {
    const qtd = Number.parseInt(form.qty, 10)
    const peso = Number(form.weight.replace(',', '.'))
    const item: ItemDoInventario = {
      id: novoId(),
      name: form.name.trim(),
      qty: Number.isFinite(qtd) && qtd >= 0 ? qtd : 1,
      weight: Number.isFinite(peso) && peso >= 0 ? peso : 0,
      notes: form.notes.trim(),
      equipped: false,
      attuned: false,
    }

    mudarDados((d) => ({ inventory: { [onde]: [...d.inventory[onde], item] } }))
    fechar()
  }

  return (
    <Modal aberto={aberto} onFechar={fechar} rotuloId="iv-tit" className="ed-card iv-card">
      <div className="ed-cab">
        <h2 id="iv-tit">Adicionar item</h2>
        <FecharModal onClick={fechar} className="static" />
      </div>
      <div className="ed-corpo">
        <AbasDoCard rotulo="Origem do item" opcoes={ABAS} valor={aba} aoMudar={setAba} />
        {aba === 'pers' ? (
          <>
            <label className="ed-campo">
              <span className="lb">Nome</span>
              <input
                data-autofoco
                value={form.name}
                placeholder="Ex.: Espada do pai de Rowan"
                autoComplete="off"
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <div className="ed-grade">
              <label className="ed-campo">
                <span className="lb">Quantidade</span>
                <input
                  inputMode="numeric"
                  value={form.qty}
                  onChange={(e) => setForm({ ...form, qty: e.target.value })}
                />
              </label>
              <label className="ed-campo">
                <span className="lb">Peso (kg)</span>
                <input
                  inputMode="decimal"
                  value={form.weight}
                  placeholder="0"
                  onChange={(e) => setForm({ ...form, weight: e.target.value })}
                />
              </label>
              <span />
            </div>
            <label className="ed-campo">
              <span className="lb">Descrição</span>
              <textarea
                rows={3}
                value={form.notes}
                placeholder="O que o item faz ou de onde veio"
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </label>
            <div className="iv-onde">
              <span className="lb">Guardar em</span>
              <EscolhaDeOnde onde={onde} aoMudar={setOnde} />
            </div>
          </>
        ) : (
          <ItensDoMestre
            campanhaId={ficha.campaignId}
            onde={onde}
            aoMudarOnde={setOnde}
            aoAdicionar={(i) =>
              mudarDados((d) => ({ inventory: { [onde]: [...d.inventory[onde], i] } }))
            }
          />
        )}
      </div>
      <div className="ed-pe">
        <Button ref={cancelarRef} type="button" size="linha" onClick={fechar}>
          CANCELAR
        </Button>
        {aba === 'pers' && (
          <Button
            ref={adicionarRef}
            type="button"
            size="linha"
            disabled={!form.name.trim()}
            onClick={adicionar}
          >
            ADICIONAR ITEM
          </Button>
        )}
      </div>
    </Modal>
  )
}

/** O item da campanha copiado para o inventário: id novo e a marca "mestre". */
function copiaDoItem(i: ItemDaCampanha): ItemDoInventario {
  const d = i.data as Partial<ItemDoInventario>
  const numero = (v: unknown, padrao: number) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : padrao
  return {
    id: novoId(),
    ref: d.ref,
    baseRef: d.baseRef,
    name: typeof d.name === 'string' && d.name ? d.name : i.name,
    qty: Math.min(99999, Math.round(numero(d.qty, 1))),
    weight: numero(d.weight, 0),
    notes: typeof d.notes === 'string' ? d.notes : '',
    equipped: false,
    attuned: false,
    fromGm: true,
  }
}

/** A aba "Do mestre": os itens que o mestre deixou na campanha; cada "Pegar" põe uma cópia na ficha. */
function ItensDoMestre({
  campanhaId,
  onde,
  aoMudarOnde,
  aoAdicionar,
}: {
  campanhaId: string
  onde: Onde
  aoMudarOnde: (o: Onde) => void
  aoAdicionar: (i: ItemDoInventario) => void
}) {
  const itens = useItensDaCampanha(campanhaId)
  const [pegos, setPegos] = useState<string[]>([])
  if (itens.isPending) return <p className="iv-vazio">Carregando…</p>
  if (itens.isError)
    return (
      <p className="iv-vazio">
        Não deu para carregar os itens do mestre.{' '}
        <button type="button" className="bj-link" onClick={() => void itens.refetch()}>
          Tentar de novo
        </button>
      </p>
    )
  if (!itens.data.length)
    return (
      <p className="iv-vazio">
        O mestre ainda não deixou itens na campanha. Quando deixar, eles aparecem aqui.
      </p>
    )
  return (
    <>
      <ul className="iv-mestre">
        {itens.data.map((i) => {
          const d = i.data as Partial<ItemDoInventario>
          return (
            <li key={i.id}>
              <span className="iv-mestre-nome">
                <b>{i.name}</b>
                <span className="fx-pq num">
                  {d.qty && d.qty > 1 ? `${d.qty}× · ` : ''}
                  {d.weight ? `${String(d.weight).replace('.', ',')} kg` : 'sem peso'}
                  {d.ref ? ' · do catálogo' : ''}
                </span>
                {d.notes && <span className="fx-pq">{d.notes}</span>}
              </span>
              <Button
                type="button"
                size="linha"
                onClick={() => {
                  aoAdicionar(copiaDoItem(i))
                  setPegos((p) => [...p, i.id])
                }}
              >
                {pegos.includes(i.id) ? 'PEGAR OUTRO' : 'PEGAR'}
              </Button>
            </li>
          )
        })}
      </ul>
      <div className="iv-onde">
        <span className="lb">Guardar em</span>
        <EscolhaDeOnde onde={onde} aoMudar={aoMudarOnde} />
      </div>
    </>
  )
}

function EscolhaDeOnde({ onde, aoMudar }: { onde: Onde; aoMudar: (o: Onde) => void }) {
  return (
    <div className="bj-chips" role="group" aria-label="Guardar em">
      <button
        type="button"
        className="bj-chip"
        aria-pressed={onde === 'equipment'}
        onClick={() => aoMudar('equipment')}
      >
        Equipamento
      </button>
      <button
        type="button"
        className="bj-chip"
        aria-pressed={onde === 'backpack'}
        onClick={() => aoMudar('backpack')}
      >
        Mochila
      </button>
    </div>
  )
}

/** Item mágico que exige sintonização: cada um é uma linha (cada um tem o seu E e o seu S). */
const separado = (r: RegistroDoConteudo) =>
  r.type === 'magicItem' && !!(r as RegistroDoConteudo<'magicItem'>).data.attunement?.required

/** Quantas unidades vêm num item do catálogo (Flechas: 20). */
const unidadesDoPacote = (r: RegistroDoConteudo) =>
  r.type === 'equipment'
    ? Math.max(1, (r as RegistroDoConteudo<'equipment'>).data.quantity ?? 1)
    : 1

const SEM_FILTRO = {}

/**
 * As bases possíveis de um item mágico (Armadura +1: qualquer armadura): a lista de slugs ou o
 * filtro de `baseItem` (categoria, alcance, `exclude`), lidas do catálogo de equipamento.
 */
function useBasesDoItem(r: RegistroDoConteudo) {
  const base = r.type === 'magicItem' ? (r as RegistroDoConteudo<'magicItem'>).data.baseItem : null
  const slugs = base?.slugs ?? []
  const filtro = base?.filter ?? null
  const porSlug = useRegistros(
    slugs.map((slug): Ref => ({ type: 'equipment', slug, origin: r.origin })),
  )
  const kind = base?.kind === 'ammunition' ? 'ammunition' : base?.kind
  const doFiltro = useRegistrosDoTipo('equipment', kind ? { kind } : SEM_FILTRO, {
    habilitado: !!filtro,
  })
  if (!base) return []
  if (!filtro)
    return slugs.flatMap((slug) => {
      const e =
        porSlug.mapa?.get(`equipment/${r.origin}/${slug}`) ??
        porSlug.mapa?.get(`equipment/2024/${slug}`)
      return e ? [e as RegistroDoConteudo<'equipment'>] : []
    })
  return (doFiltro.registros ?? []).filter((e) =>
    Object.entries(filtro).every(([k, v]) => {
      const lista = ([] as unknown[]).concat(v).map(String)
      if (k === 'exclude') return !lista.includes(e.slug)
      return lista.includes(String((e.data as unknown as Record<string, unknown>)[k]))
    }),
  )
}

/** A escolha da base do item mágico que serve em várias (só aparece com mais de uma). */
function EscolhaDaBase({
  registro,
  valor,
  aoMudar,
}: {
  registro: RegistroDoConteudo
  valor: string | null
  aoMudar: (slug: string | null) => void
}) {
  const bases = useBasesDoItem(registro)
  const varias = bases.length > 1
  const valida = bases.some((b) => b.slug === valor)
  // Começa na primeira base (troca de item: volta para a primeira da nova lista).
  useEffect(() => {
    if (varias && !valida) aoMudar(bases[0].slug)
    if (!varias && valor !== null) aoMudar(null)
  }, [varias, valida, bases, valor, aoMudar])
  if (!varias) return null
  return (
    <div className="ct-filtro">
      <span className="lb">Base</span>
      <Escolha
        rotulo="Base"
        valor={valor ?? ''}
        opcoes={bases.map((b) => ({ valor: b.slug, rotulo: b.name }))}
        aoMudar={aoMudar}
      />
    </div>
  )
}

/**
 * Põe o item do catálogo no inventário: o que já tem a mesma `ref` soma na quantidade (onde ele
 * estiver); senão, uma linha nova. Equipamento vendido em pacote entra por unidade.
 */
function comItemDoCatalogo(
  d: DadosDnd2024,
  r: RegistroDoConteudo,
  pacotes: number,
  onde: Onde,
  base: Ref | undefined,
) {
  const ref = { type: r.type, slug: r.slug, origin: r.origin }
  const pacote = unidadesDoPacote(r)
  const qty = pacotes * pacote
  if (!separado(r))
    for (const lugar of ['equipment', 'backpack'] as const) {
      const igual = d.inventory[lugar].find(
        (i) =>
          i.ref?.type === ref.type &&
          i.ref.slug === ref.slug &&
          i.ref.origin === ref.origin &&
          i.baseRef?.slug === base?.slug,
      )
      if (igual)
        return {
          inventory: {
            [lugar]: d.inventory[lugar].map((i) =>
              i.id === igual.id ? { ...i, qty: Math.min(99999, i.qty + qty) } : i,
            ),
          },
        }
    }
  const peso = r.type === 'equipment' ? (r as RegistroDoConteudo<'equipment'>).data.weightKg : 0
  const item: ItemDoInventario = {
    id: novoId(),
    ref,
    baseRef: base,
    name: r.name,
    qty,
    weight: (peso ?? 0) / pacote,
    notes: '',
    equipped: false,
    attuned: false,
  }
  return { inventory: { [onde]: [...d.inventory[onde], item] } }
}

export function Inventario() {
  const { mudarDados } = useDnd()
  const [aberto, setAberto] = useState(false)
  const [doCatalogo, setDoCatalogo] = useState(false)
  const [qtd, setQtd] = useState('1')
  const [onde, setOnde] = useState<Onde>('backpack')
  const [base, setBase] = useState<string | null>(null)
  return (
    <>
      <Lista onde="equipment" titulo="Equipamento" />
      <Lista onde="backpack" titulo="Mochila" />
      <div className="ct-adicionar">
        <BotaoAdicionar onClick={() => setAberto(true)}>Adicionar item</BotaoAdicionar>
        <BotaoAdicionar onClick={() => setDoCatalogo(true)}>Do catálogo</BotaoAdicionar>
      </div>
      <ModalAdicionarItem aberto={aberto} onFechar={() => setAberto(false)} />
      <ModalDoCatalogo
        aberto={doCatalogo}
        onFechar={() => setDoCatalogo(false)}
        titulo="Item do catálogo"
        tipos={['equipment', 'magicItem']}
        extras={(r) => (
          <div className="ct-extras">
            {!separado(r) && (
              <label className="ct-filtro">
                <span className="lb">
                  {unidadesDoPacote(r) > 1 ? `Pacotes de ${unidadesDoPacote(r)}` : 'Quantidade'}
                </span>
                <input
                  className="ed-in ct-qtd"
                  inputMode="numeric"
                  value={qtd}
                  onChange={(e) => setQtd(e.target.value)}
                />
              </label>
            )}
            <EscolhaDaBase registro={r} valor={base} aoMudar={setBase} />
            <EscolhaDeOnde onde={onde} aoMudar={setOnde} />
          </div>
        )}
        aoAdicionar={(r) => {
          const n = Number.parseInt(qtd, 10)
          const pacotes = separado(r) ? 1 : Number.isFinite(n) && n > 0 ? n : 1
          const baseRef: Ref | undefined =
            r.type === 'magicItem' && base
              ? { type: 'equipment', slug: base, origin: r.origin }
              : undefined
          mudarDados((d) => comItemDoCatalogo(d, r, pacotes, onde, baseRef))
        }}
      />
    </>
  )
}

interface Moeda {
  chave: 'cp' | 'sp' | 'ep' | 'gp' | 'pp'
  sigla: string
  nome: string
  cor: string
  /** Moeda opcional: só aparece com essa chave ligada. */
  extra?: 'showEp' | 'showPp'
}

const MOEDAS: Moeda[] = [
  { chave: 'cp', sigla: 'PC', nome: 'peça de cobre', cor: '#b87333' },
  { chave: 'sp', sigla: 'PP', nome: 'peça de prata', cor: '#c0c0c0' },
  { chave: 'ep', sigla: 'PE', nome: 'peça de electro', cor: '#d8c77a', extra: 'showEp' },
  { chave: 'gp', sigla: 'PO', nome: 'peça de ouro', cor: '#d4a24c' },
  { chave: 'pp', sigla: 'PL', nome: 'peça de platina', cor: '#e5e4e2', extra: 'showPp' },
]

/** As moedas: o dono e o mestre (também na ficha de um jogador) editam. */
export function Moedas() {
  return (
    <EdicaoDoMestre>
      <MoedasDaFicha />
    </EdicaoDoMestre>
  )
}

function MoedasDaFicha() {
  const { dados, mudarDados, podeEditar } = useDnd()
  const c = dados.coins
  const visiveis = MOEDAS.filter((m) => !m.extra || c[m.extra])
  const ocultas = MOEDAS.filter((m) => m.extra && !c[m.extra])
  return (
    <>
      <div className="fx-moedas num">
        {visiveis.map((m) => (
          <div key={m.chave} className="ft fx-moeda-t" title={m.nome}>
            {m.extra && podeEditar && (
              <button
                type="button"
                className="fx-moeda-x"
                aria-label={`Ocultar ${m.nome}`}
                title={`Ocultar ${m.nome}`}
                onClick={() => m.extra && mudarDados({ coins: { [m.extra]: false } })}
              >
                ×
              </button>
            )}
            <span className="lb">
              <i className="fx-moeda" style={{ background: m.cor }} />
              {m.sigla}
            </span>
            <CampoNumerico
              className="fx-val2"
              rotulo={`Quantidade de ${m.nome}`}
              valor={c[m.chave]}
              min={0}
              max={9999999}
              aoMudar={(v) => mudarDados({ coins: { [m.chave]: v } })}
            />
          </div>
        ))}
      </div>
      {podeEditar && ocultas.length > 0 && (
        <div className="fx-moedas-add">
          {ocultas.map((m) => (
            <button
              key={m.chave}
              type="button"
              className="bj-link"
              onClick={() => m.extra && mudarDados({ coins: { [m.extra]: true } })}
            >
              + {m.nome.replace('peça', 'Peça')}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
