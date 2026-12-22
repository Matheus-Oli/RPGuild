import { useQueryClient } from '@tanstack/react-query'
import { EyeOff } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { definicaoDoSistema } from '@/features/fichas/sistemas/registro'
import {
  chaveDaCampanha,
  chaveDosMembros,
  useMembros,
  type DetalheDaCampanha,
} from '@/lib/api/campanhas'
import { isApiError } from '@/lib/api/problem'
import { pedirTeste, type TesteDoPedido } from '@/lib/api/rolagens'
import { CampoDaDL } from './CampoDaDL'
import { lerDL } from './checkFu'
import { TIPO_LIVRE, useDadosLivres } from './dadosLivres'
import { DL_DO_APOIO, type TipoDoPedidoFu } from './pedidoFu'
import { BANDEJA_LIVRE } from './regras'
import { SeletorDeDados } from './SeletorDeDados'

/** Os tipos do pedido e os dados livres (que não são um Check: o card é o comum). */
type Tipo = TipoDoPedidoFu | 'livre'

const TIPOS: { id: Tipo; nome: string; dica: string }[] = [
  {
    id: 'simples',
    nome: 'Teste',
    dica: 'Cada chamado rola o teste contra o nível de dificuldade.',
  },
  {
    id: 'aberto',
    nome: 'Aberto',
    dica: 'Sem nível de dificuldade: o resultado (7+, 10+, 13+, 16+) diz o quão bem cada um foi.',
  },
  {
    id: 'oposto',
    nome: 'Oposto',
    dica: 'Dois lados rolam o mesmo teste: vence o maior. Falha crítica é o menor e sucesso crítico o maior; empate, repitam.',
  },
  {
    id: 'grupo',
    nome: 'Em grupo',
    dica: `Um líder e os apoios: cada apoio rola contra ${DL_DO_APOIO}; o líder ganha +1 por apoio que passou e a maior força de Laço com ele.`,
  },
  {
    id: 'iniciativa',
    nome: 'Iniciativa',
    dica: 'Teste em grupo de DES + AST contra a maior Iniciativa entre os adversários. Todos somam o modificador de Iniciativa.',
  },
  {
    id: 'livre',
    nome: 'Dados livres',
    dica: 'Cada chamado rola os dados que você montar, sem atributos nem nível de dificuldade.',
  },
]

/** O par da Iniciativa do conflito (p. 61). */
const CHAVE_DA_INICIATIVA = 'dex+ins'

/** O texto do erro ao pedir: 409 (já tem um aberto), 400 (jogador recusado) ou o da API. */
function erroAoPedir(erro: unknown): string {
  if (!isApiError(erro)) return 'Não foi possível pedir o teste. Confira a conexão e tente de novo.'
  if (erro.status === 409) return 'Já existe um pedido aberto. Encerre-o para pedir outro.'
  if (erro.status === 400 && Array.isArray(erro.problem.rejected))
    return 'Algum jogador escolhido não está mais na mesa. Confira a lista e tente de novo.'
  return erro.problem.detail ?? 'Não foi possível pedir o teste.'
}

/**
 * "Pedir teste" do Fabula Ultima (só o mestre): o Check (um dos dez pares de atributos), o tipo
 * (com Difficulty Level, Open, Opposed, Group ou a Iniciativa do conflito) e quem rola. No
 * Opposed, um chamado de cada lado (o outro pode ser o próprio mestre, com uma ficha de NPC); no
 * Group e na Iniciativa, o líder. Nos dados livres, só a fórmula. Um pedido aberto por vez.
 */
export function PedirCheckDoFu({
  campanha,
  meuId,
}: {
  campanha: DetalheDaCampanha
  meuId: string | undefined
}) {
  const queryClient = useQueryClient()
  const def = definicaoDoSistema(campanha.system.slug)
  const membros = useMembros(campanha.id)
  const jogadores = (membros.data ?? []).filter((m) => m.role === 'player')
  const aberto = (campanha.tray ?? BANDEJA_LIVRE).rollRequest
  // Os dez pares, sem ficha nenhuma: só a chave e o nome importam aqui.
  const pares = useMemo(
    () => (def ? def.testes(def.dadosIniciais()).filter((t) => t.categoria === 'fu_check') : []),
    [def],
  )
  const [tipo, setTipo] = useState<Tipo>('simples')
  const [chave, setChave] = useState<string | null>(null)
  const [dl, setDl] = useState('10')
  const [iniciativa, setIniciativa] = useState('')
  /** Começam todos marcados: guarda só quem o mestre desmarcou. */
  const [fora, setFora] = useState<Set<string>>(() => new Set())
  const [ladoA, setLadoA] = useState<string | null>(null)
  const [ladoB, setLadoB] = useState<string | null>(null)
  const [lider, setLider] = useState<string | null>(null)
  const [cego, setCego] = useState(false)
  const livres = useDadosLivres()
  /** A DL só o mestre vê (vai na `dc`). */
  const [escondida, setEscondida] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const idDaIniciativa = useId()

  const chaveUsada = tipo === 'iniciativa' ? CHAVE_DA_INICIATIVA : chave
  const par = pares.find((p) => p.key === chaveUsada) ?? null
  const chamados = jogadores.filter((j) => !fora.has(j.userId))
  const liderValido = !!lider && chamados.some((j) => j.userId === lider)
  const dlLida = lerDL(dl)
  const iniciativaLida = lerDL(iniciativa)
  const pronto =
    tipo === 'livre'
      ? livres.valida && chamados.length > 0
      : !!par &&
        (tipo === 'simples'
          ? chamados.length > 0 && dlLida != null
          : tipo === 'aberto'
            ? chamados.length > 0
            : tipo === 'oposto'
              ? !!ladoA && !!ladoB && ladoA !== ladoB
              : tipo === 'grupo'
                ? liderValido && chamados.length >= 2 && dlLida != null
                : liderValido && iniciativaLida != null)

  if (aberto?.status === 'open')
    return (
      <div className="bj-aviso" role="status">
        <span>
          Já há um pedido aberto: <b>{aberto.check.label}</b>. Encerre-o no card acima para pedir
          outro.
        </span>
      </div>
    )

  const pedir = async () => {
    if (!pronto || enviando || (tipo !== 'livre' && !par)) return
    setEnviando(true)
    setErro(null)
    const check: TesteDoPedido =
      tipo === 'livre' || !par
        ? { type: TIPO_LIVRE, key: livres.formula, label: livres.formula }
        : { type: 'fu_check', key: par.key, label: par.label }
    let userIds = chamados.map((j) => j.userId)
    if (tipo === 'simples' && dlLida != null) check.dl = dlLida
    if (tipo === 'oposto' && par && ladoA && ladoB) {
      check.opposed = { type: 'fu_check', key: par.key, label: par.label, userId: ladoB }
      userIds = [ladoA]
    }
    if ((tipo === 'grupo' || tipo === 'iniciativa') && lider) {
      check.group = { leaderId: lider }
      check.dl = tipo === 'grupo' ? dlLida : iniciativaLida
      if (tipo === 'iniciativa') {
        check.initiative = true
        check.label = 'Iniciativa (DES + AST)'
      }
    }
    // DL escondida: vai na `dc`, que só o mestre recebe.
    const dc =
      escondida && tipo !== 'aberto' && tipo !== 'oposto' && tipo !== 'livre' ? check.dl : undefined
    if (dc != null) {
      delete check.dl
      check.hiddenDl = true
    }
    try {
      const pedido = await pedirTeste(campanha.id, {
        check,
        userIds,
        ...(dc != null ? { dc } : {}),
        ...(cego ? { blind: true } : {}),
      })
      queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(campanha.id), (c) =>
        c?.tray ? { ...c, tray: { ...c.tray, rollRequest: pedido } } : c,
      )
      setChave(null)
      setLadoA(null)
      setLadoB(null)
      setLider(null)
      setIniciativa('')
      livres.limpar()
      setCego(false)
    } catch (e) {
      setErro(erroAoPedir(e))
      if (isApiError(e) && e.status === 409)
        void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanha.id), exact: true })
      if (isApiError(e) && e.status === 400)
        void queryClient.invalidateQueries({ queryKey: chaveDosMembros(campanha.id) })
    } finally {
      setEnviando(false)
    }
  }

  const nomeDoTipo = TIPOS.find((t) => t.id === tipo)?.nome ?? ''
  const rotuloDoBotao =
    tipo === 'livre'
      ? livres.valida
        ? `PEDIR ${livres.formula.toUpperCase()}`
        : 'ESCOLHA OS DADOS'
      : !par
        ? 'ESCOLHA O TESTE'
        : tipo === 'iniciativa'
          ? 'PEDIR A INICIATIVA'
          : `PEDIR ${tipo === 'simples' ? '' : `${nomeDoTipo} `}${par.label}`.toUpperCase()
  // O outro lado do Opposed: os jogadores e o próprio mestre (com um NPC).
  const ladosB = [
    ...jogadores.filter((j) => j.userId !== ladoA).map((j) => ({ id: j.userId, nome: j.name })),
    ...(meuId ? [{ id: meuId, nome: 'Você (NPC)' }] : []),
  ]
  const semJogadores = membros.isPending ? (
    <p className="bj-vazio">Carregando os jogadores…</p>
  ) : !jogadores.length ? (
    <p className="bj-vazio">Ainda não há jogadores na mesa.</p>
  ) : null

  return (
    <div className="bj-bloco" role="tabpanel" aria-label="Pedir teste">
      <span className="lb">Tipo de teste</span>
      <div className="bj-chips" role="group" aria-label="Tipo de teste">
        {TIPOS.map((t) => (
          <button
            key={t.id}
            type="button"
            className="bj-chip"
            title={t.dica}
            aria-pressed={tipo === t.id}
            onClick={() => setTipo(t.id)}
          >
            {t.nome}
          </button>
        ))}
      </div>
      <p className="bj-vazio">{TIPOS.find((t) => t.id === tipo)?.dica}</p>

      {tipo === 'livre' && <SeletorDeDados livres={livres} />}
      {tipo !== 'iniciativa' && tipo !== 'livre' && (
        <>
          <span className="lb">Teste (dois atributos)</span>
          <div className="bj-testes" role="group" aria-label="Teste pedido">
            {pares.map((p) => (
              <button
                key={p.key}
                type="button"
                className="bj-teste"
                aria-pressed={chave === p.key}
                onClick={() => setChave(p.key)}
              >
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {tipo === 'oposto' ? (
        <>
          <span className="lb">Quem é chamado</span>
          {semJogadores ?? (
            <div className="bj-chips" role="group" aria-label="Quem é chamado">
              {jogadores.map((j) => (
                <button
                  key={j.userId}
                  type="button"
                  className="bj-chip"
                  aria-pressed={ladoA === j.userId}
                  onClick={() => {
                    setLadoA(j.userId)
                    if (ladoB === j.userId) setLadoB(null)
                  }}
                >
                  {j.name}
                </button>
              ))}
            </div>
          )}
          <span className="lb">Contra quem</span>
          <div className="bj-chips" role="group" aria-label="Contra quem">
            {ladosB.map((l) => (
              <button
                key={l.id}
                type="button"
                className="bj-chip"
                aria-pressed={ladoB === l.id}
                onClick={() => setLadoB(l.id)}
              >
                {l.nome}
              </button>
            ))}
          </div>
          {ladoB === meuId && (
            <p className="bj-vazio">
              Você rola o seu lado pelo card do pedido, com uma ficha de NPC.
            </p>
          )}
        </>
      ) : (
        <>
          <span className="lb">Quem rola</span>
          {semJogadores ?? (
            <div className="bj-chips" role="group" aria-label="Quem rola">
              {jogadores.map((j) => (
                <button
                  key={j.userId}
                  type="button"
                  className="bj-chip"
                  aria-pressed={!fora.has(j.userId)}
                  onClick={() =>
                    setFora((f) => {
                      const novo = new Set(f)
                      if (novo.has(j.userId)) novo.delete(j.userId)
                      else novo.add(j.userId)
                      return novo
                    })
                  }
                >
                  {j.name}
                </button>
              ))}
            </div>
          )}
          {(tipo === 'grupo' || tipo === 'iniciativa') && chamados.length > 0 && (
            <>
              <span className="lb">Líder · os outros apoiam</span>
              <div className="bj-chips" role="group" aria-label="Líder">
                {chamados.map((j) => (
                  <button
                    key={j.userId}
                    type="button"
                    className="bj-chip"
                    aria-pressed={lider === j.userId}
                    onClick={() => setLider(j.userId)}
                  >
                    {j.name}
                  </button>
                ))}
              </div>
            </>
          )}
          {(tipo === 'simples' || tipo === 'grupo') && (
            <>
              <CampoDaDL valor={dl} aoMudar={setDl} />
              <p className="bj-vazio">
                {escondida ? 'Só você vê o ND.' : 'Todos veem o ND.'}
                {tipo === 'grupo' &&
                  ` Ela vale para o líder; os apoios rolam contra ${DL_DO_APOIO}.`}
              </p>
            </>
          )}
          {tipo === 'iniciativa' && (
            <div className="fu-dl">
              <label className="lb" htmlFor={idDaIniciativa}>
                Maior Iniciativa entre os adversários (o ND do líder)
              </label>
              <input
                id={idDaIniciativa}
                className="fu-dl-num num"
                inputMode="numeric"
                placeholder="12"
                maxLength={2}
                value={iniciativa}
                onChange={(e) =>
                  setIniciativa(e.target.value.replace(/\D/g, '').replace(/^0+/, ''))
                }
              />
            </div>
          )}
        </>
      )}

      {(tipo === 'simples' || tipo === 'grupo' || tipo === 'iniciativa') && (
        <button
          type="button"
          className="bj-oc"
          aria-pressed={escondida}
          onClick={() => setEscondida((e) => !e)}
        >
          <EyeOff aria-hidden="true" size={18} strokeWidth={1.8} />
          <span>
            <b>Esconder o ND</b>
            <small>Só você vê o ND e quem passou; os jogadores veem só o resultado.</small>
          </span>
          <span className="bj-sw" aria-hidden="true" />
        </button>
      )}

      <button
        type="button"
        className="bj-oc"
        aria-pressed={cego}
        onClick={() => setCego((c) => !c)}
      >
        <EyeOff aria-hidden="true" size={18} strokeWidth={1.8} />
        <span>
          <b>Teste cego (nem você vê)</b>
          <small>Só quem rolou vê o resultado, até revelar.</small>
        </span>
        <span className="bj-sw" aria-hidden="true" />
      </button>

      {erro && (
        <p className="bj-erro" role="alert">
          {erro}
        </p>
      )}
      <Button
        type="button"
        className="bj-rolar"
        disabled={!pronto || enviando}
        onClick={() => void pedir()}
      >
        {rotuloDoBotao}
      </Button>
    </div>
  )
}
