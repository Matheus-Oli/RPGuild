import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { useFichas, type FichaDaLista } from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  apagarMaterial,
  aprovarFabricacao,
  cancelarFabricacao,
  criarMaterial,
  darMaterial,
  editarMaterial,
  recusarFabricacao,
  useEstoqueDeMateriais,
  usePedidosDeFabricacao,
  type MaterialDoEstoque,
  type PedidoDeFabricacao,
} from '@/lib/api/materiais'
import {
  apagarEsfera,
  criarEsfera,
  pegarEsfera,
  useBauDeTecnosferas,
  type EsferaDoBau,
} from '@/lib/api/tecnosferas'
import { avisar } from '@/lib/avisos'
import { avisoDoValor, VALOR_MINIMO, zenit } from '@/features/fichas/sistemas/fu/natural/materiais'
import { nomeDoArtesao, rotuloDoStatus } from '@/features/fichas/sistemas/fu/natural/pedidos'
import { REGRA_FU } from '@/features/fichas/sistemas/fu/regrasDaMesa'
import { HOPLOSFERAS, hoplosferaDoCatalogo } from '@/features/fichas/sistemas/fu/techno/hoplosferas'
import { modoDaMesa } from '@/features/fichas/sistemas/fu/techno/tecnosferas'
import { ModalConfirmar } from './ModalConfirmar'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'

const tentar = async (f: () => Promise<unknown>, ok?: string) => {
  try {
    await f()
    if (ok) avisar(ok)
    return true
  } catch (e) {
    avisar(mensagemDoErro(e), 'erro')
    return false
  }
}

const inteiro = (texto: string, padrao: number, max: number) => {
  const n = Number.parseInt(texto.replace(/\D/g, ''), 10)
  return Number.isFinite(n) ? Math.min(max, n) : padrao
}

function Titulo({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">
      {children}
    </span>
  )
}

/** Escolher a ficha de um jogador (pílulas; com muitas fichas, a lista com busca do site). */
function EscolhaDaFicha({
  fichas,
  valor,
  aoMudar,
  rotulo,
}: {
  fichas: FichaDaLista[]
  valor: string
  aoMudar: (id: string) => void
  rotulo: string
}) {
  if (!fichas.length)
    return <span className="text-sm text-muted-foreground">Nenhum jogador tem ficha ainda.</span>
  return (
    <Escolha
      rotulo={rotulo}
      compacta
      valor={valor}
      opcoes={fichas.map((f) => ({ valor: f.id, rotulo: f.name, detalhe: f.owner.name }))}
      aoMudar={aoMudar}
    />
  )
}

// ---------------------------------------------------------------- Fabula Ultima: estoque

function LinhaDoMaterial({
  campanhaId,
  m,
  fichas,
}: {
  campanhaId: string
  m: MaterialDoEstoque
  fichas: FichaDaLista[]
}) {
  const [qtd, setQtd] = useState(String(m.quantity))
  const [dar, setDar] = useState('1')
  const [para, setPara] = useState(fichas[0]?.id ?? '')
  const [apagando, setApagando] = useState(false)
  const fichaDe = fichas.some((f) => f.id === para) ? para : (fichas[0]?.id ?? '')
  const salvarQtd = () => {
    const nova = inteiro(qtd, m.quantity, 999)
    if (nova === m.quantity) return
    void tentar(() =>
      editarMaterial(campanhaId, m.id, {
        name: m.name,
        unitValue: m.unitValue,
        quantity: nova,
        note: m.note,
      }),
    )
  }
  return (
    <li className="flex flex-col gap-2 rounded border border-border p-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <b className="break-words">{m.name}</b>
        <span className="text-sm text-muted-foreground tabular-nums">{zenit(m.unitValue)}</span>
        <label className="flex items-center gap-1 text-sm">
          Qtd.
          <Entrada
            className="w-16"
            inputMode="numeric"
            aria-label={`Quantidade de ${m.name} no estoque`}
            value={qtd}
            onChange={(e) => setQtd(e.target.value)}
            onBlur={salvarQtd}
            onKeyDown={(e) => e.key === 'Enter' && salvarQtd()}
          />
        </label>
        <button
          type="button"
          className="cf-remover"
          aria-label={`Apagar ${m.name}`}
          onClick={() => setApagando(true)}
        >
          <Trash2 aria-hidden="true" size={15} strokeWidth={1.8} /> Apagar
        </button>
      </div>
      {m.note && <span className="text-sm text-muted-foreground">{m.note}</span>}
      {m.quantity > 0 && fichas.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm">Entregar</span>
          <Entrada
            className="w-16"
            inputMode="numeric"
            aria-label={`Unidades de ${m.name} a entregar`}
            value={dar}
            onChange={(e) => setDar(e.target.value)}
          />
          <span className="text-sm">para</span>
          <EscolhaDaFicha
            fichas={fichas}
            valor={fichaDe}
            aoMudar={setPara}
            rotulo={`Ficha que recebe ${m.name}`}
          />
          <Button
            type="button"
            size="linha"
            disabled={!fichaDe}
            onClick={() =>
              void tentar(
                () =>
                  darMaterial(
                    campanhaId,
                    m.id,
                    fichaDe,
                    Math.max(1, Math.min(m.quantity, inteiro(dar, 1, 999))),
                  ),
                'Material entregue.',
              )
            }
          >
            ENTREGAR
          </Button>
        </div>
      )}
      <ModalConfirmar
        aberto={apagando}
        onFechar={() => setApagando(false)}
        titulo="Apagar o material do estoque?"
        texto={`"${m.name}" sai do estoque da campanha. O que já está nas fichas continua lá.`}
        rotulo="APAGAR"
        onConfirmar={() => apagarMaterial(campanhaId, m.id).then(() => avisar('Material apagado.'))}
      />
    </li>
  )
}

function Estoque({ campanhaId, fichas }: { campanhaId: string; fichas: FichaDaLista[] }) {
  const estoque = useEstoqueDeMateriais(campanhaId)
  const [nome, setNome] = useState('')
  const [valor, setValor] = useState(String(VALOR_MINIMO))
  const [qtd, setQtd] = useState('1')
  const lista = estoque.data ?? []
  const valorNovo = inteiro(valor, VALOR_MINIMO, 99999999)
  return (
    <div className="cartao flex flex-col gap-3 p-6 max-lg:p-[18px]">
      <Titulo>ESTOQUE DE MATERIAIS</Titulo>
      <p className="m-0 text-sm text-muted-foreground">
        Os materiais que o grupo guarda. Entregue unidades à ficha de um jogador; para recolher da
        ficha para o estoque, abra a ficha dele (card Materiais e fabricação).
      </p>
      {estoque.isSuccess && !lista.length && (
        <p className="m-0 text-muted-foreground">O estoque está vazio.</p>
      )}
      {lista.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {lista.map((m) => (
            <LinhaDoMaterial
              key={`${m.id}-${m.updatedAt}`}
              campanhaId={campanhaId}
              m={m}
              fichas={fichas}
            />
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">Novo material</span>
          <Entrada
            className="w-56"
            maxLength={80}
            placeholder="Ex.: Minério de ferro"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">Valor (z)</span>
          <Entrada
            className="w-24"
            inputMode="numeric"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">Qtd.</span>
          <Entrada
            className="w-16"
            inputMode="numeric"
            value={qtd}
            onChange={(e) => setQtd(e.target.value)}
          />
        </label>
        <Button
          type="button"
          size="linha"
          disabled={!nome.trim()}
          onClick={() =>
            void tentar(
              () =>
                criarMaterial(campanhaId, {
                  name: nome.trim(),
                  unitValue: valorNovo,
                  quantity: inteiro(qtd, 1, 999),
                  note: '',
                }),
              'Material no estoque.',
            ).then((ok) => ok && setNome(''))
          }
        >
          PÔR NO ESTOQUE
        </Button>
      </div>
      {avisoDoValor(valorNovo) && (
        <span className="text-sm text-muted-foreground">{avisoDoValor(valorNovo)}</span>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Fabula Ultima: pedidos

function UmPedido({
  campanhaId,
  p,
  mestre,
}: {
  campanhaId: string
  p: PedidoDeFabricacao
  mestre: boolean
}) {
  const [nota, setNota] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const fazer = (f: () => Promise<unknown>, ok: string) => {
    setOcupado(true)
    void tentar(f, ok).then(() => setOcupado(false))
  }
  return (
    <li className="flex flex-col gap-1 rounded border border-border p-2">
      <span>
        <b>{p.itemName}</b> · {p.characterName}
        {mestre && ` (${p.ownerName})`} · custo {zenit(p.cost)}
      </span>
      <span className="text-sm text-muted-foreground">
        Artesão: {nomeDoArtesao(p)}
        {p.fee > 0 && ` · cobra ${zenit(p.fee)}`}
      </span>
      <span className="text-sm text-muted-foreground">
        Materiais:{' '}
        {p.materials.map((m) => `${m.quantity}× ${m.name} (${zenit(m.unitValue)})`).join(', ')}
      </span>
      {p.note && <span className="text-sm text-muted-foreground">“{p.note}”</span>}
      {mestre ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="linha"
            disabled={ocupado}
            onClick={() => fazer(() => aprovarFabricacao(campanhaId, p.id), 'Pedido aprovado.')}
          >
            APROVAR
          </Button>
          <Entrada
            className="w-56"
            maxLength={200}
            aria-label="Motivo da recusa"
            placeholder="Motivo (opcional)"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
          />
          <Button
            type="button"
            size="linha"
            disabled={ocupado}
            onClick={() =>
              fazer(() => recusarFabricacao(campanhaId, p.id, nota.trim()), 'Pedido recusado.')
            }
          >
            RECUSAR
          </Button>
        </div>
      ) : (
        <div>
          <Button
            type="button"
            size="linha"
            disabled={ocupado}
            onClick={() => fazer(() => cancelarFabricacao(campanhaId, p.id), 'Pedido cancelado.')}
          >
            CANCELAR PEDIDO
          </Button>
        </div>
      )}
    </li>
  )
}

function Pedidos({ campanhaId, mestre }: { campanhaId: string; mestre: boolean }) {
  const pedidos = usePedidosDeFabricacao(campanhaId)
  const pendentes = pedidos.data?.filter((p) => p.status === 'pending') ?? []
  const decididos = pedidos.data?.filter((p) => p.status !== 'pending').slice(0, 10) ?? []
  return (
    <div className="cartao flex flex-col gap-3 p-6 max-lg:p-[18px]">
      <Titulo>{mestre ? 'PEDIDOS DE FABRICAÇÃO' : 'MEUS PEDIDOS DE FABRICAÇÃO'}</Titulo>
      <p className="m-0 text-sm text-muted-foreground">
        {mestre
          ? 'Aprovar tira os materiais usados (por inteiro) e a taxa do artesão NPC da ficha, e põe o item na mochila. Recusar não mexe em nada.'
          : 'Os pedidos que você mandou da sua ficha (card Materiais e fabricação). O mestre aprova ou recusa.'}
      </p>
      {pedidos.isSuccess && !pendentes.length && (
        <p className="m-0 text-muted-foreground">Nenhum pedido esperando.</p>
      )}
      {pendentes.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {pendentes.map((p) => (
            <UmPedido key={p.id} campanhaId={campanhaId} p={p} mestre={mestre} />
          ))}
        </ul>
      )}
      {decididos.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm">Decididos há pouco</summary>
          <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0 text-sm">
            {decididos.map((p) => (
              <li key={p.id}>
                {p.itemName} · {p.characterName}: {rotuloDoStatus(p)}
                {p.decisionNote && p.status === 'rejected' && ` (${p.decisionNote})`}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Fabula Ultima: baú

const nomeDaEsfera = (e: EsferaDoBau) =>
  e.kind === 'hoplosphere'
    ? (hoplosferaDoCatalogo(String(e.data.catalog ?? ''))?.livro ?? e.name)
    : e.name

function Bau({
  campanhaId,
  mestre,
  fichas,
}: {
  campanhaId: string
  mestre: boolean
  /** As fichas que podem receber: todas as de jogador (mestre) ou só as minhas (jogador). */
  fichas: FichaDaLista[]
}) {
  const bau = useBauDeTecnosferas(campanhaId)
  const [para, setPara] = useState('')
  const [apagando, setApagando] = useState<EsferaDoBau | null>(null)
  const fichaDe = fichas.some((f) => f.id === para) ? para : (fichas[0]?.id ?? '')
  const lista = bau.data ?? []
  return (
    <div className="cartao flex flex-col gap-3 p-6 max-lg:p-[18px]">
      <Titulo>BAÚ DE TECNOSFERAS</Titulo>
      <p className="m-0 text-sm text-muted-foreground">
        {mestre
          ? 'As tecnosferas que o grupo achou. Passe uma esfera para a ficha de um jogador; para devolver ao baú, abra a ficha (card Tecnosferas).'
          : 'As tecnosferas do grupo. Pegue uma para a sua ficha; para devolver, use o card Tecnosferas da ficha.'}
      </p>
      {(mestre || fichas.length > 1) && fichas.length > 0 && lista.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm">Pegar para</span>
          <EscolhaDaFicha
            fichas={fichas}
            valor={fichaDe}
            aoMudar={setPara}
            rotulo="Ficha que recebe a tecnosfera"
          />
        </div>
      )}
      {bau.isSuccess && !lista.length && (
        <p className="m-0 text-muted-foreground">O baú está vazio.</p>
      )}
      {lista.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {lista.map((e) => (
            <li
              key={e.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded border border-border p-2"
            >
              <b className="flex-auto break-words">{nomeDaEsfera(e)}</b>
              <span className="text-sm text-muted-foreground">
                {e.kind === 'hoplosphere' ? 'hoplosfera' : 'mnemosfera'}
              </span>
              {fichaDe && (
                <Button
                  type="button"
                  size="linha"
                  onClick={() =>
                    void tentar(
                      () => pegarEsfera(campanhaId, e.id, fichaDe),
                      'A tecnosfera foi para a ficha.',
                    )
                  }
                >
                  PEGAR
                </Button>
              )}
              {mestre && (
                <button
                  type="button"
                  className="cf-remover"
                  aria-label={`Apagar ${nomeDaEsfera(e)}`}
                  onClick={() => setApagando(e)}
                >
                  <Trash2 aria-hidden="true" size={15} strokeWidth={1.8} /> Apagar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!mestre && !fichas.length && (
        <p className="m-0 text-sm text-muted-foreground">
          Crie a sua ficha para pegar tecnosferas do baú.
        </p>
      )}
      {mestre && (
        <div className="flex flex-wrap items-center gap-2">
          <Escolha
            rotulo="Pôr uma hoplosfera no baú"
            acao
            compacta
            placeholder="Pôr uma hoplosfera no baú…"
            valor=""
            opcoes={HOPLOSFERAS.map((h) => ({ valor: h.id, rotulo: `${h.d66} · ${h.livro}` }))}
            aoMudar={(v) =>
              void tentar(
                () =>
                  criarEsfera(campanhaId, {
                    kind: 'hoplosphere',
                    name: hoplosferaDoCatalogo(v)?.livro ?? v,
                    data: { catalog: v, notes: '' },
                  }),
                'Hoplosfera no baú.',
              )
            }
          />
          <Button
            type="button"
            size="linha"
            onClick={() =>
              void tentar(
                () =>
                  criarEsfera(campanhaId, {
                    kind: 'mnemosphere',
                    name: 'Mnemosfera',
                    data: { classCatalog: null, skills: [], heroic: null, notes: '' },
                  }),
                'Mnemosfera vazia no baú.',
              )
            }
          >
            <Plus aria-hidden="true" size={15} strokeWidth={1.8} />
            MNEMOSFERA VAZIA
          </Button>
        </div>
      )}
      <ModalConfirmar
        aberto={!!apagando}
        onFechar={() => setApagando(null)}
        titulo="Apagar a tecnosfera do baú?"
        texto={apagando ? `"${nomeDaEsfera(apagando)}" sai do baú de vez.` : ''}
        rotulo="APAGAR"
        onConfirmar={async () => {
          if (!apagando) return
          await apagarEsfera(campanhaId, apagando.id)
          avisar('Tecnosfera apagada.')
        }}
      />
    </div>
  )
}

// ---------------------------------------------------------------- a seção

/**
 * ITENS DO GRUPO (só Fabula Ultima; opcional, o mestre liga em Configurações, Seções): o estoque de
 * materiais, os pedidos de fabricação e o baú de tecnosferas, cada parte com a regra dela ligada. O jogador vê só o baú e os próprios pedidos.
 */
export function SecaoItensDoGrupo({
  detalhe,
  meuId,
  aberta,
  onAlternar,
}: {
  detalhe: DetalheDaCampanha
  meuId: string | undefined
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
}) {
  const mestre = detalhe.role === 'gm'
  const fichas = useFichas(detalhe.id)
  const regras = detalhe.ruleOptions.optionalRules
  const materiais = regras.includes(REGRA_FU.materials)
  const bau = modoDaMesa(regras) !== 'off'
  const deJogadores = (fichas.data ?? []).filter((f) => !f.isNpc)
  const minhas = deJogadores.filter((f) => f.owner.userId === meuId)
  return (
    <Secao id="itens" titulo="Itens do grupo" aberta={aberta} onAlternar={onAlternar}>
      {!materiais && !bau && (
        <p className="m-0 text-muted-foreground">
          {mestre
            ? 'Ligue "Materiais e fabricação" ou as Tecnosferas em Regras da mesa para usar o estoque, os pedidos e o baú aqui.'
            : 'Nada por aqui ainda: o mestre não ligou materiais nem tecnosferas nesta mesa.'}
        </p>
      )}
      {materiais && mestre && <Estoque campanhaId={detalhe.id} fichas={deJogadores} />}
      {materiais && <Pedidos campanhaId={detalhe.id} mestre={mestre} />}
      {bau && (
        <Bau campanhaId={detalhe.id} mestre={mestre} fichas={mestre ? deJogadores : minhas} />
      )}
    </Secao>
  )
}
