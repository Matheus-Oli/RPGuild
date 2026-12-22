import { useQueryClient } from '@tanstack/react-query'
import { EyeOff } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { definicaoDoSistema } from '@/features/fichas/sistemas/registro'
import {
  CATEGORIAS_COM_CHECK,
  type CategoriaDoTeste,
  type TesteDaFicha,
} from '@/features/fichas/sistemas/tipos'
import {
  chaveDaCampanha,
  chaveDosMembros,
  useMembros,
  type DetalheDaCampanha,
} from '@/lib/api/campanhas'
import { isApiError } from '@/lib/api/problem'
import { pedirTeste, type Dificuldade, type TesteDoPedido } from '@/lib/api/rolagens'
import { CampoDaPerda } from './CampoDaPerda'
import { TIPO_LIVRE, useDadosLivres } from './dadosLivres'
import { useBandeja, type PedidoPronto } from './estado'
import { perdaDeSanidadeValida } from './formula'
import { NOME_DA_DIFICULDADE } from './niveis'
import { OrdemDeCombate } from './OrdemDeCombate'
import { BANDEJA_LIVRE } from './regras'
import { SeletorDeDados } from './SeletorDeDados'

const GRUPOS: { id: string; nome: string; categorias: CategoriaDoTeste[] }[] = [
  { id: 'skill', nome: 'Perícias', categorias: ['skill'] },
  { id: 'ability', nome: 'Características', categorias: ['ability'] },
  { id: 'outros', nome: 'Sorte e Sanidade', categorias: ['luck', 'sanity'] },
]

type Tipo = 'simples' | 'combinado' | 'oposto' | 'combate' | 'livre'

const TIPOS: { id: Tipo; nome: string; dica: string }[] = [
  { id: 'simples', nome: 'Simples', dica: 'Cada chamado rola o teste.' },
  {
    id: 'combinado',
    nome: 'Combinado',
    dica: 'Uma rolagem comparada com duas perícias: o card mostra o nível em cada uma.',
  },
  {
    id: 'oposto',
    nome: 'Oposto',
    dica: 'Dois lados, cada um com o seu teste: vence o maior nível de sucesso (no empate, o maior valor).',
  },
  {
    id: 'combate',
    nome: 'Combate',
    dica: 'Corpo a corpo: quem ataca rola luta ou arma; quem defende escolhe Esquivar ou contra-atacar. O card diz quem acertou.',
  },
  {
    id: 'livre',
    nome: 'Dados livres',
    dica: 'Cada chamado rola os dados que você montar, sem perícia nem dificuldade.',
  },
]

const DIFICULDADES: Dificuldade[] = ['regular', 'hard', 'extreme']

const idDoTeste = (t: TesteDaFicha) => `${t.categoria}:${t.key}`

/** O texto do erro ao pedir: 409 (já tem um aberto), 400 (jogador recusado) ou o da API. */
function erroAoPedir(erro: unknown): string {
  if (!isApiError(erro)) return 'Não foi possível pedir o teste. Confira a conexão e tente de novo.'
  if (erro.status === 409) return 'Já existe um pedido aberto. Encerre-o para pedir outro.'
  if (erro.status === 400 && Array.isArray(erro.problem.rejected))
    return 'Algum jogador escolhido não está mais na mesa. Confira a lista e tente de novo.'
  return erro.problem.detail ?? 'Não foi possível pedir o teste.'
}

/** Os chips de um teste do sistema (grupo e teste), usados para o teste, o segundo e o oposto. */
function EscolhaDoTeste({
  testes,
  valor,
  aoMudar,
  rotulo,
  grupos = GRUPOS,
}: {
  testes: TesteDaFicha[]
  valor: string | null
  aoMudar: (id: string | null) => void
  rotulo: string
  grupos?: typeof GRUPOS
}) {
  // O grupo segue o teste escolhido (um pedido pronto vem de fora: a Sanidade da criatura), até a
  // pessoa trocar de grupo.
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const doValor = testes.find((t) => idDoTeste(t) === valor)
  const grupoDoValor = doValor && grupos.find((g) => g.categorias.includes(doValor.categoria))?.id
  const noEscolhido =
    !doValor || grupos.find((g) => g.id === escolhido)?.categorias.includes(doValor.categoria)
  const grupo = (noEscolhido ? escolhido : null) ?? grupoDoValor ?? grupos[0].id
  const categorias = grupos.find((g) => g.id === grupo)?.categorias ?? []
  const doGrupo = testes.filter((t) => categorias.includes(t.categoria))
  return (
    <>
      {grupos.length > 1 && (
        <div className="bj-chips" role="group" aria-label={`${rotulo}: grupo`}>
          {grupos.map((g) => (
            <button
              key={g.id}
              type="button"
              className="bj-chip"
              aria-pressed={grupo === g.id}
              onClick={() => {
                setEscolhido(g.id)
                aoMudar(null)
              }}
            >
              {g.nome}
            </button>
          ))}
        </div>
      )}
      <div className="bj-testes" role="group" aria-label={rotulo}>
        {doGrupo.map((t) => (
          <button
            key={idDoTeste(t)}
            type="button"
            className="bj-teste"
            aria-pressed={valor === idDoTeste(t)}
            onClick={() => aoMudar(idDoTeste(t))}
          >
            <span>{t.label}</span>
          </button>
        ))}
      </div>
    </>
  )
}

/**
 * "Pedir teste" do Call of Cthulhu (só o mestre): o teste (perícia, característica, Sorte ou
 * Sanidade), a dificuldade (Normal, Difícil ou Extremo, que todos veem) e quem rola. No combinado,
 * uma segunda perícia comparada com a mesma rolagem; no oposto, um chamado de cada lado (o outro
 * lado pode ser o próprio mestre, com uma ficha de NPC) e o teste de cada um; nos dados livres, só a
 * fórmula. Um pedido aberto por vez.
 */
export function PedirTesteDoD100({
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
  // Os testes do sistema sem ficha nenhuma: só a chave e o nome importam aqui.
  const testes = useMemo(
    () =>
      def
        ? def.testes(def.dadosIniciais()).filter((t) => CATEGORIAS_COM_CHECK.includes(t.categoria))
        : [],
    [def],
  )
  const [tipo, setTipo] = useState<Tipo>('simples')
  const [testeId, setTesteId] = useState<string | null>(null)
  const [segundoId, setSegundoId] = useState<string | null>(null)
  const [opostoId, setOpostoId] = useState<string | null>(null)
  /** Começam todos marcados: guarda só quem o mestre desmarcou. */
  const [fora, setFora] = useState<Set<string>>(() => new Set())
  /** Oposto: um de cada lado. */
  const [ladoA, setLadoA] = useState<string | null>(null)
  const [ladoB, setLadoB] = useState<string | null>(null)
  /** Combate: quem ataca e quem defende (um jogador, ou o mestre com um NPC). */
  const [atacante, setAtacante] = useState<string | null>(null)
  const [defensor, setDefensor] = useState<string | null>(null)
  const [dificuldade, setDificuldade] = useState<Dificuldade>('regular')
  const [cego, setCego] = useState(false)
  const livres = useDadosLivres()
  /** Teste de Sanidade: a perda ("1/1d6"); vazio = sem perda. */
  const [perda, setPerda] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  // O pedido pronto (a perda de Sanidade de uma criatura, pela ficha dela): teste de Sanidade com a perda.
  const pedidoPronto = useBandeja((s) => s.pedidoPronto)
  const [lido, setLido] = useState<PedidoPronto | null>(null)
  if (pedidoPronto && pedidoPronto !== lido) {
    setLido(pedidoPronto)
    setTipo('simples')
    setTesteId('sanity:sanity')
    setPerda(pedidoPronto.perdaDeSanidade)
  }
  useEffect(() => {
    if (pedidoPronto) useBandeja.getState().limparPedido()
  }, [pedidoPronto])

  const achar = (id: string | null) => testes.find((t) => idDoTeste(t) === id) ?? null
  const teste = achar(testeId)
  const segundo = achar(segundoId)
  const oposto = achar(opostoId)
  const chamados = jogadores.filter((j) => !fora.has(j.userId))
  const comPerda = tipo === 'simples' && teste?.categoria === 'sanity'
  const perdaInvalida = comPerda && !!perda.trim() && !perdaDeSanidadeValida(perda)
  // No combate, o lado chamado é sempre um jogador; o outro pode ser o mestre.
  const combateValido =
    !!atacante && !!defensor && atacante !== defensor && (atacante !== meuId || defensor !== meuId)
  const pronto =
    tipo === 'combate'
      ? combateValido
      : tipo === 'livre'
        ? livres.valida && chamados.length > 0
        : !!teste &&
          !perdaInvalida &&
          (tipo === 'simples'
            ? chamados.length > 0
            : tipo === 'combinado'
              ? chamados.length > 0 && !!segundo && segundoId !== testeId
              : !!ladoA && !!ladoB && ladoA !== ladoB && !!oposto)

  if (aberto?.status === 'open')
    return (
      <div className="bj-aviso" role="status">
        <span>
          Já há um pedido aberto: <b>{aberto.check.label}</b>. Encerre-o no card acima para pedir
          outro.
        </span>
      </div>
    )

  /** O combate como um teste oposto: o lado chamado é o jogador (o atacante, se for jogador). */
  const pedirCombate = async () => {
    if (!combateValido || !atacante || !defensor) return
    const jogadorAtaca = atacante !== meuId
    const [ladoChamado, outro] = jogadorAtaca ? [atacante, defensor] : [defensor, atacante]
    const ataque = { type: 'skill', key: 'fightingBrawl', label: 'Ataque' }
    const defesa = { type: 'skill', key: 'dodge', label: 'Defesa' }
    const [doChamado, doOutro] = jogadorAtaca ? [ataque, defesa] : [defesa, ataque]
    const check: TesteDoPedido = {
      ...doChamado,
      opposed: { ...doOutro, userId: outro },
      combat: jogadorAtaca ? 'attacker' : 'defender',
    }
    return pedirTeste(campanha.id, {
      check,
      userIds: [ladoChamado],
      ...(cego ? { blind: true } : {}),
    })
  }

  const pedir = async () => {
    if (!pronto || enviando) return
    if (tipo === 'combate') {
      setEnviando(true)
      setErro(null)
      try {
        const pedido = await pedirCombate()
        if (pedido)
          queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(campanha.id), (c) =>
            c?.tray ? { ...c, tray: { ...c.tray, rollRequest: pedido } } : c,
          )
        setAtacante(null)
        setDefensor(null)
        setCego(false)
      } catch (e) {
        setErro(erroAoPedir(e))
        if (isApiError(e) && e.status === 409)
          void queryClient.invalidateQueries({
            queryKey: chaveDaCampanha(campanha.id),
            exact: true,
          })
      } finally {
        setEnviando(false)
      }
      return
    }
    if (tipo !== 'livre' && !teste) return
    setEnviando(true)
    setErro(null)
    const check: TesteDoPedido =
      tipo === 'livre' || !teste
        ? { type: TIPO_LIVRE, key: livres.formula, label: livres.formula }
        : { type: teste.categoria, key: teste.key, label: teste.label }
    if (tipo !== 'livre' && tipo !== 'oposto' && dificuldade !== 'regular')
      check.difficulty = dificuldade
    if (comPerda && perda.trim()) check.sanityLoss = perda.trim()
    if (tipo === 'combinado' && segundo)
      check.second = { type: segundo.categoria, key: segundo.key, label: segundo.label }
    if (tipo === 'oposto' && oposto && ladoB)
      check.opposed = {
        type: oposto.categoria,
        key: oposto.key,
        label: oposto.label,
        userId: ladoB,
      }
    try {
      const pedido = await pedirTeste(campanha.id, {
        check,
        userIds: tipo === 'oposto' && ladoA ? [ladoA] : chamados.map((j) => j.userId),
        ...(cego ? { blind: true } : {}),
      })
      queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(campanha.id), (c) =>
        c?.tray ? { ...c, tray: { ...c.tray, rollRequest: pedido } } : c,
      )
      setTesteId(null)
      setSegundoId(null)
      setOpostoId(null)
      setLadoA(null)
      setLadoB(null)
      setDificuldade('regular')
      setCego(false)
      setPerda('')
      livres.limpar()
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

  // Combate: os jogadores e o próprio mestre (com um NPC), dos dois lados.
  const lutadores = [
    ...jogadores.map((j) => ({ id: j.userId, nome: j.name })),
    ...(meuId ? [{ id: meuId, nome: 'Você (NPC)' }] : []),
  ]
  const nomeDe = (id: string | null) => lutadores.find((l) => l.id === id)?.nome ?? ''
  const rotuloDoBotao =
    tipo === 'combate'
      ? combateValido
        ? `PEDIR COMBATE: ${nomeDe(atacante)} ataca ${nomeDe(defensor)}`.toUpperCase()
        : 'ESCOLHA QUEM ATACA E QUEM DEFENDE'
      : tipo === 'livre'
        ? livres.valida
          ? `PEDIR ${livres.formula.toUpperCase()}`
          : 'ESCOLHA OS DADOS'
        : !teste
          ? 'ESCOLHA O TESTE'
          : tipo === 'combinado' && segundo
            ? `PEDIR ${teste.label} + ${segundo.label}`.toUpperCase()
            : tipo === 'oposto' && oposto
              ? `PEDIR ${teste.label} × ${oposto.label}`.toUpperCase()
              : `PEDIR ${teste.label.toUpperCase()}`
  // O outro lado do oposto: os jogadores e o próprio mestre (com um NPC).
  const ladosB = [
    ...jogadores.filter((j) => j.userId !== ladoA).map((j) => ({ id: j.userId, nome: j.name })),
    ...(meuId ? [{ id: meuId, nome: 'Você (NPC)' }] : []),
  ]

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

      {tipo === 'combate' ? (
        <>
          <span className="lb">Quem ataca</span>
          <div className="bj-chips" role="group" aria-label="Quem ataca">
            {lutadores.map((l) => (
              <button
                key={l.id}
                type="button"
                className="bj-chip"
                aria-pressed={atacante === l.id}
                onClick={() => {
                  setAtacante(l.id)
                  if (defensor === l.id) setDefensor(null)
                }}
              >
                {l.nome}
              </button>
            ))}
          </div>
          <span className="lb">Quem defende</span>
          <div className="bj-chips" role="group" aria-label="Quem defende">
            {lutadores
              .filter((l) => l.id !== atacante && !(atacante === meuId && l.id === meuId))
              .map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className="bj-chip"
                  aria-pressed={defensor === l.id}
                  onClick={() => setDefensor(l.id)}
                >
                  {l.nome}
                </button>
              ))}
          </div>
          <p className="bj-vazio">
            Cada lado escolhe com o que rola no card do pedido. Para arma de fogo não há defesa: o
            atirador rola pela ficha, com o alcance.
          </p>
          <OrdemDeCombate campanhaId={campanha.id} />
        </>
      ) : tipo === 'livre' ? (
        <SeletorDeDados livres={livres} />
      ) : (
        <>
          <span className="lb">{tipo === 'oposto' ? 'Teste de quem é chamado' : 'Teste'}</span>
          <EscolhaDoTeste
            testes={testes}
            valor={testeId}
            aoMudar={setTesteId}
            rotulo="Teste pedido"
          />
        </>
      )}

      {tipo === 'combinado' && (
        <>
          <span className="lb">Segunda perícia (a mesma rolagem)</span>
          <EscolhaDoTeste
            testes={testes.filter((t) => idDoTeste(t) !== testeId)}
            valor={segundoId}
            aoMudar={setSegundoId}
            rotulo="Segunda perícia"
            grupos={GRUPOS.slice(0, 2)}
          />
        </>
      )}

      {tipo === 'combate' ? null : tipo === 'oposto' ? (
        <>
          <span className="lb">Quem é chamado</span>
          {membros.isPending ? (
            <p className="bj-vazio">Carregando os jogadores…</p>
          ) : jogadores.length ? (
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
          ) : (
            <p className="bj-vazio">Ainda não há jogadores na mesa.</p>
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
          <span className="lb">Teste do outro lado</span>
          <EscolhaDoTeste
            testes={testes}
            valor={opostoId}
            aoMudar={setOpostoId}
            rotulo="Teste do outro lado"
          />
          {ladoB === meuId && (
            <p className="bj-vazio">
              Você rola o seu lado pelo card do pedido, com uma ficha de NPC.
            </p>
          )}
        </>
      ) : (
        <>
          <span className="lb">Quem rola</span>
          {membros.isPending ? (
            <p className="bj-vazio">Carregando os jogadores…</p>
          ) : jogadores.length ? (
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
          ) : (
            <p className="bj-vazio">Ainda não há jogadores na mesa.</p>
          )}

          {comPerda && (
            <CampoDaPerda
              valor={perda}
              aoMudar={setPerda}
              dica="Sucesso/fracasso, como no livro. Cada um perde o que rolar, e a ficha desconta."
            />
          )}

          {tipo !== 'livre' && (
            <>
              <span className="lb">Dificuldade · todos veem</span>
              <div className="bj-chips" role="group" aria-label="Dificuldade">
                {DIFICULDADES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className="bj-chip"
                    aria-pressed={dificuldade === d}
                    onClick={() => setDificuldade(d)}
                  >
                    {NOME_DA_DIFICULDADE[d]}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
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
          <small>Só quem rolou vê o resultado, até revelar. Bom para esconderijo e afins.</small>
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
