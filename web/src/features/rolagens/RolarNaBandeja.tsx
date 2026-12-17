import { EyeOff, Lock, Minus } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { extrasDoD100, formulaDoTeste, resolverTeste } from '@/features/fichas/rolagens/modo'
import { useCriticos } from '@/features/fichas/sistemas/dnd2024/uso/criticos'
import { definicaoDoSistema } from '@/features/fichas/sistemas/registro'
import {
  checkDoTeste,
  type CategoriaDoTeste,
  type TesteDaFicha,
} from '@/features/fichas/sistemas/tipos'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { remendarFicha, useFicha, useFichas } from '@/lib/api/fichas'
import type { ModoDaRolagem, Rolagem, RolagemPelaBandeja } from '@/lib/api/rolagens'
import { cn } from '@/lib/utils'
import { AlvosDoConflitoFu } from './AlvosDoConflitoFu'
import { CampoDaDL } from './CampoDaDL'
import { CampoDaPerda } from './CampoDaPerda'
import { lerDL, SITUACIONAIS } from './checkFu'
import { formulaValida, perdaDeSanidadeValida } from './formula'
import { PedirCheckDoFu } from './PedirCheckDoFu'
import { PedirTeste } from './PedirTeste'
import { PedirTesteDoD100 } from './PedirTesteDoD100'
import { useBandeja, useMinimizada } from './estado'
import { TituloMinimizavel } from './TituloMinimizavel'
import { EXTRAS_DA_BANDEJA } from './niveis'
import {
  BANDEJA_LIVRE,
  bonusDoTeste,
  conferirBandeja,
  segundoDoPedido,
  textoDoBloqueio,
} from './regras'
import { useEnviarPelaBandeja } from './useEnviarPelaBandeja'

const MAXIMO_DE_DADOS_LIVRES = 12

type Grupo = { id: string; nome: string; categorias: CategoriaDoTeste[] }

const GRUPOS_DO_D20: Grupo[] = [
  { id: 'pericias', nome: 'Perícias', categorias: ['skill'] },
  { id: 'atributos', nome: 'Atributos', categorias: ['ability'] },
  { id: 'salvaguardas', nome: 'Salvaguardas', categorias: ['saving_throw'] },
  { id: 'ataques', nome: 'Ataques', categorias: ['attack', 'damage'] },
  { id: 'outros', nome: 'Outros', categorias: ['initiative', 'spell', 'other'] },
]

/** Call of Cthulhu: perícias, características e os testes de Sorte e de Sanidade. */
const GRUPOS_DO_D100: Grupo[] = [
  { id: 'pericias', nome: 'Perícias', categorias: ['skill'] },
  { id: 'atributos', nome: 'Características', categorias: ['ability'] },
  { id: 'outros', nome: 'Sorte e Sanidade', categorias: ['luck', 'sanity', 'other'] },
]

/** Fabula Ultima: os dez pares de atributos. */
const GRUPOS_DO_FU: Grupo[] = [{ id: 'checks', nome: 'Checks', categorias: ['fu_check'] }]

const LADOS = [4, 6, 8, 10, 12, 20, 100] as const
type Lado = (typeof LADOS)[number]
const SEM_DADOS = Object.fromEntries(LADOS.map((l) => [l, 0])) as Record<Lado, number>

const MODOS: { id: ModoDaRolagem; rotulo: string; classe: string }[] = [
  { id: 'normal', rotulo: 'NORMAL', classe: 'm-n' },
  { id: 'advantage', rotulo: 'VANTAGEM', classe: 'm-v' },
  { id: 'disadvantage', rotulo: 'DESVANT.', classe: 'm-d' },
]

const idDoTeste = (t: TesteDaFicha) => `${t.categoria}:${t.key}`

/** A fórmula dos dados livres: "2d6+1d20+3". */
function formulaLivre(dados: Record<Lado, number>, modificador: number) {
  const termos = LADOS.filter((l) => dados[l] > 0).map((l) => `${dados[l]}d${l}`)
  if (!termos.length) return ''
  const mod = modificador ? `${modificador > 0 ? '+' : '-'}${Math.abs(modificador)}` : ''
  return termos.join('+') + mod
}

interface RolarNaBandejaProps {
  campanha: DetalheDaCampanha
  meuId: string | undefined
}

/** Sistema sem catálogo: os testes saem só do `data`. */
const semCatalogo = () => undefined

/**
 * Rolar pela bandeja: "Da ficha" com os `testes` do sistema (o jogador, as fichas dele; o mestre,
 * todas da campanha), "Dados livres" (até 12 dados e modificador) e, para o mestre, "Pedir teste".
 * O mestre pode deixar a próxima rolagem oculta; o jogador, escondida (ele e o mestre veem), se a
 * mesa deixar. Depois de rolar, 4 s de espera ("AGUARDE Xs"; no
 * 429, o tempo da API). O que a pessoa montou continua lá quando dá erro. Fora do modo livre, o
 * jogador vê só o aviso (o teste pedido ele rola pelo card do pedido).
 */
export function RolarNaBandeja({ campanha, meuId }: RolarNaBandejaProps) {
  const mestre = campanha.role === 'gm'
  const bandeja = campanha.tray ?? BANDEJA_LIVRE
  const def = definicaoDoSistema(campanha.system.slug)
  const GRUPOS =
    def?.rolagem === 'd100' ? GRUPOS_DO_D100 : def?.rolagem === 'fu' ? GRUPOS_DO_FU : GRUPOS_DO_D20
  const [aba, setAba] = useState<'ficha' | 'livre' | 'pedido'>('ficha')
  // Um pedido pronto (perda de Sanidade da criatura) abre a aba do pedido.
  const temPedidoPronto = useBandeja((s) => !!s.pedidoPronto)
  if (temPedidoPronto && aba !== 'pedido' && campanha.role === 'gm') setAba('pedido')
  const [oculta, setOculta] = useState(false)
  const podeEsconder = mestre || (campanha.ruleOptions?.allowHiddenRolls ?? true)
  const oQueRolarId = useId()
  const oQueRolarMinimizado = useMinimizada('oQueRolar')
  const { enviar, rolando, erro, setErro, segundos, aguardando } = useEnviarPelaBandeja(campanha.id)

  // Da ficha: o jogador, as dele; o mestre, todas (as dos jogadores só para ler os bônus).
  const fichas = useFichas(campanha.id)
  const possiveis = (fichas.data ?? []).filter((f) => mestre || f.owner.userId === meuId)
  const [fichaId, setFichaId] = useState<string | null>(null)
  const escolhida = possiveis.find((f) => f.id === fichaId) ?? possiveis[0] ?? null
  const fichaEscolhida = escolhida?.id ?? ''
  /** A API só deixa rolar com as fichas da própria pessoa (o mestre: os NPCs). */
  const fichaPropria = escolhida?.owner.userId === meuId
  const ficha = useFicha(fichaEscolhida)
  const lidos = useMemo(
    () => (def && ficha.data ? def.lerDados(ficha.data.data) : undefined),
    [def, ficha.data],
  )
  // O conteúdo do sistema (catálogo) que os bônus usam; o sistema da campanha não muda.
  const catalogo = (def?.useCatalogo ?? semCatalogo)(lidos)
  // O dano do ataque marcado como crítico (20 natural ou "Tratar como crítico") sai em dobro: a
  // lista refaz quando o estado dos críticos muda, como os cards da ficha.
  const criticos = useCriticos((s) => s.criticos)
  const testes = useMemo(
    () => (def && lidos !== undefined ? def.testes(lidos, catalogo) : []),
    // `criticos` não entra na conta: só faz a lista refazer (o dano lê o estado ao montar o teste).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [def, lidos, catalogo, criticos],
  )
  const [grupo, setGrupo] = useState(GRUPOS[0].id)
  const doGrupo = testes.filter((t) =>
    GRUPOS.find((g) => g.id === grupo)?.categorias.includes(t.categoria),
  )
  const [testeId, setTesteId] = useState<string | null>(null)
  const teste = doGrupo.find((t) => idDoTeste(t) === testeId) ?? null
  const [modo, setModo] = useState<ModoDaRolagem>('normal')
  /**
   * Call of Cthulhu: dados de bônus (positivo) ou de penalidade (negativo). Fabula Ultima: o
   * modificador situacional.
   */
  const [extras, setExtras] = useState(0)
  /** Call of Cthulhu: a perda do teste de Sanidade ("1/1d6"); vazio = sem perda. */
  const [perda, setPerda] = useState('')
  /** Fabula Ultima: a Difficulty Level do Check; vazia = sem DL. */
  const [dl, setDl] = useState('')

  // Dados livres.
  const [dados, setDados] = useState(SEM_DADOS)
  const [modificador, setModificador] = useState('')
  const totalDeDados = LADOS.reduce((s, l) => s + dados[l], 0)
  const mod = Number.parseInt(modificador.replace('−', '-'), 10) || 0
  const formula = formulaLivre(dados, mod)
  const livreValida = !!formula && formulaValida(formula)

  const pronto = aba === 'ficha' ? !!teste : livreValida

  const mudarDado = (lado: Lado, passo: 1 | -1) =>
    setDados((d) => {
      if (passo > 0 && totalDeDados >= MAXIMO_DE_DADOS_LIVRES) return d
      return { ...d, [lado]: Math.max(0, d[lado] + passo) }
    })

  const rolar = async () => {
    if (!pronto || aguardando || rolando) return
    const visibility =
      oculta && podeEsconder
        ? mestre
          ? ('gm_hidden' as const)
          : ('hidden' as const)
        : ('public' as const)
    let corpo: RolagemPelaBandeja
    if (aba === 'ficha' && teste && fichaPropria) {
      if (teste.categoria === 'sanity' && perda.trim() && !perdaDeSanidadeValida(perda)) {
        setErro('A perda de Sanidade precisa ser sucesso/fracasso, como 1/1d6.')
        return
      }
      const check = checkDoTeste({ ...teste, perdaDeSanidade: perda, dl: lerDL(dl) })
      const { aviso, rollRequestId } = conferirBandeja(bandeja, meuId, mestre, check, teste.combate)
      if (aviso) {
        setErro(aviso)
        return
      }
      const resolvido = resolverTeste(teste, modo)
      corpo = {
        characterId: fichaEscolhida,
        description: resolvido.descricao,
        formula: formulaDoTeste(teste, extras),
        mode: resolvido.mode,
        visibility,
        ...(check
          ? { check: { ...check, ...segundoDoPedido(bandeja, rollRequestId, testes) } }
          : {}),
        ...(rollRequestId ? { rollRequestId } : {}),
        ...extrasDoD100(teste, extras),
      }
    } else if (aba === 'ficha' && teste && escolhida) {
      // O mestre com a ficha de um jogador: a API não aceita o `characterId` dela, então vai como
      // rolagem sem ficha, com o bônus e o nome do personagem na descrição.
      const resolvido = resolverTeste(teste, modo)
      // No Call of Cthulhu e no Fabula Ultima vai o teste, para o nível ou o HR aparecer.
      const check =
        teste.alvo != null || teste.atributos ? checkDoTeste({ ...teste, dl: lerDL(dl) }) : null
      corpo = {
        description: `${resolvido.descricao} · ${escolhida.name}`,
        formula: formulaDoTeste(teste, extras),
        mode: resolvido.mode,
        visibility,
        ...(check ? { check } : {}),
        ...extrasDoD100(teste, extras),
      }
    } else {
      const { aviso } = conferirBandeja(bandeja, meuId, mestre, null)
      if (aviso) {
        setErro(aviso)
        return
      }
      corpo = { formula, mode: 'normal', visibility }
    }

    // Depois de cair: o que o teste faz (o crítico do D&D) e a marca de melhoria do sistema.
    const dados = lidos
    const oposto = !!corpo.rollRequestId && !!bandeja.rollRequest?.check.opposed
    const depois =
      aba === 'ficha' && teste
        ? (r: Rolagem) => {
            teste.aoRolar?.(r)
            const remendo =
              fichaPropria && dados !== undefined
                ? def?.depoisDeRolar?.(dados, r, { oposto, npc: escolhida.isNpc })
                : null
            if (remendo)
              void remendarFicha(fichaEscolhida, { data: remendo as Record<string, unknown> })
          }
        : undefined
    if (await enviar(corpo, depois)) {
      if (aba === 'ficha' && teste?.usaD20) setModo('normal')
      if (aba === 'ficha' && (teste?.alvo != null || teste?.atributos)) setExtras(0)
      if (aba === 'ficha' && teste?.atributos) setDl('')
      if (aba === 'ficha' && teste?.categoria === 'sanity') setPerda('')
      setOculta(false)
    }
  }

  const bloqueio = mestre ? null : textoDoBloqueio(bandeja, meuId)
  if (bloqueio)
    return (
      <div className="bj-aviso" role="status">
        <Lock aria-hidden="true" size={18} strokeWidth={1.8} />
        <span>{bloqueio}</span>
      </div>
    )

  const rotuloDoBotao = aguardando
    ? `AGUARDE ${segundos}s`
    : aba === 'ficha'
      ? teste
        ? `ROLAR ${teste.label.toUpperCase()}`
        : 'ESCOLHA O QUE ROLAR'
      : formula
        ? `ROLAR ${formula.toUpperCase()}`
        : 'ESCOLHA OS DADOS'

  return (
    <>
      <div className="bj-abas" role="tablist" aria-label="Tipo de rolagem">
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'ficha'}
          onClick={() => setAba('ficha')}
        >
          Da ficha
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'livre'}
          onClick={() => setAba('livre')}
        >
          Dados livres
        </button>
        {mestre && (
          <button
            type="button"
            role="tab"
            aria-selected={aba === 'pedido'}
            onClick={() => setAba('pedido')}
          >
            Pedir teste
          </button>
        )}
      </div>

      {aba === 'pedido' ? (
        def?.rolagem === 'd100' ? (
          <PedirTesteDoD100 campanha={campanha} meuId={meuId} />
        ) : def?.rolagem === 'fu' ? (
          <>
            <PedirCheckDoFu campanha={campanha} meuId={meuId} />
            <AlvosDoConflitoFu campanha={campanha} />
          </>
        ) : (
          <PedirTeste campanha={campanha} />
        )
      ) : aba === 'ficha' ? (
        <div className="bj-bloco" role="tabpanel" aria-label="Da ficha">
          {!def ? (
            <p className="bj-vazio">Este sistema ainda não tem ficha no RPGuild.</p>
          ) : fichas.isPending ? (
            <p className="bj-vazio">Carregando as fichas…</p>
          ) : !possiveis.length ? (
            <p className="bj-vazio">
              {mestre
                ? 'Ainda não há fichas nesta campanha. Use os dados livres.'
                : 'Você ainda não tem ficha nesta campanha. Use os dados livres.'}
            </p>
          ) : (
            <>
              {possiveis.length > 1 && (
                <>
                  <span className="lb">Ficha</span>
                  <div className="bj-chips" role="group" aria-label="Ficha">
                    {possiveis.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className="bj-chip"
                        aria-pressed={f.id === fichaEscolhida}
                        title={f.isNpc ? 'NPC' : `Ficha de ${f.owner.name}`}
                        onClick={() => {
                          setFichaId(f.id)
                          setTesteId(null)
                        }}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {escolhida && !fichaPropria && (
                <p className="bj-vazio">
                  Ficha de {escolhida.owner.name}: você rola com o bônus dela, como rolagem sem
                  ficha. Não entra no histórico da ficha nem responde a um pedido.
                </p>
              )}
              <TituloMinimizavel parte="oQueRolar" controla={oQueRolarId}>
                O que rolar
              </TituloMinimizavel>
              <div id={oQueRolarId} className="bj-bloco" hidden={oQueRolarMinimizado}>
                <div className="bj-chips" role="group" aria-label="Categoria">
                  {GRUPOS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      className="bj-chip"
                      aria-pressed={grupo === g.id}
                      onClick={() => {
                        setGrupo(g.id)
                        setTesteId(null)
                      }}
                    >
                      {g.nome}
                    </button>
                  ))}
                </div>
                {ficha.isPending ? (
                  <p className="bj-vazio">Carregando a ficha…</p>
                ) : doGrupo.length ? (
                  <div className="bj-testes" role="group" aria-label="Teste">
                    {doGrupo.map((t) => (
                      <button
                        key={idDoTeste(t)}
                        type="button"
                        className="bj-teste"
                        aria-pressed={testeId === idDoTeste(t)}
                        onClick={() => setTesteId(idDoTeste(t))}
                      >
                        <span>{t.label}</span>
                        <b className="num">{bonusDoTeste(t)}</b>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="bj-vazio">Nada para rolar aqui nesta ficha.</p>
                )}
                {teste?.categoria === 'sanity' && fichaPropria && (
                  <CampoDaPerda valor={perda} aoMudar={setPerda} />
                )}
                {teste?.alvo != null && teste.categoria !== 'sanity' && (
                  <div className="bj-modo" role="group" aria-label="Dados de bônus e de penalidade">
                    {EXTRAS_DA_BANDEJA.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={m.classe}
                        title={m.titulo}
                        aria-label={m.titulo}
                        aria-pressed={extras === m.id}
                        onClick={() => setExtras(m.id)}
                      >
                        {m.rotulo}
                      </button>
                    ))}
                  </div>
                )}
                {teste?.atributos && (
                  <>
                    <CampoDaDL valor={dl} aoMudar={setDl} />
                    <div className="bj-modo" role="group" aria-label="Modificador situacional">
                      {SITUACIONAIS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          className={m.id < 0 ? 'm-d' : m.id > 0 ? 'm-v' : 'm-n'}
                          title={m.titulo}
                          aria-label={m.titulo}
                          aria-pressed={extras === m.id}
                          onClick={() => setExtras(m.id)}
                        >
                          {m.rotulo}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {teste?.usaD20 && (
                  <div className="bj-modo" role="group" aria-label="Próxima rolagem de d20">
                    {MODOS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={m.classe}
                        aria-pressed={modo === m.id}
                        onClick={() => setModo(m.id)}
                      >
                        {m.rotulo}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="bj-bloco" role="tabpanel" aria-label="Dados livres">
          <div className="bj-dados">
            {LADOS.map((l) => (
              <span key={l} className="bj-d-w">
                <button
                  type="button"
                  className="bj-d"
                  aria-label={`Adicionar d${l}${dados[l] ? ` (${dados[l]} no total)` : ''}`}
                  title="Clique para adicionar · botão direito para tirar"
                  disabled={totalDeDados >= MAXIMO_DE_DADOS_LIVRES}
                  onClick={() => mudarDado(l, 1)}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    mudarDado(l, -1)
                  }}
                >
                  d{l}
                  {dados[l] > 0 && (
                    <span className="bj-d-n num" aria-hidden="true">
                      {dados[l]}
                    </span>
                  )}
                </button>
                {dados[l] > 0 && (
                  <button
                    type="button"
                    className="bj-d-tirar"
                    aria-label={`Tirar um d${l}`}
                    onClick={() => mudarDado(l, -1)}
                  >
                    <Minus aria-hidden="true" size={12} strokeWidth={2.4} />
                  </button>
                )}
              </span>
            ))}
          </div>
          <div className="bj-linha">
            <label className="lb" htmlFor="bj-mod">
              Modificador
            </label>
            <input
              id="bj-mod"
              className="bj-mod num"
              inputMode="numeric"
              placeholder="+0"
              maxLength={4}
              value={modificador}
              onChange={(e) => setModificador(e.target.value.replace(/[^0-9+\-−]/g, ''))}
            />
            <span className="bj-pq">
              {totalDeDados}/{MAXIMO_DE_DADOS_LIVRES} dados
            </span>
            <button
              type="button"
              className="bj-link"
              style={{ marginLeft: 'auto' }}
              onClick={() => {
                setDados(SEM_DADOS)
                setModificador('')
              }}
            >
              Limpar
            </button>
          </div>
        </div>
      )}

      {podeEsconder && aba !== 'pedido' && (
        <button
          type="button"
          className="bj-oc"
          aria-pressed={oculta}
          onClick={() => setOculta((o) => !o)}
        >
          <EyeOff aria-hidden="true" size={18} strokeWidth={1.8} />
          <span>
            <b>{mestre ? 'Oculta (só o mestre vê)' : 'Escondida (você e o mestre veem)'}</b>
            <small>
              A mesa vê que você rolou e quais dados, sem os números. Você pode revelar depois.
            </small>
          </span>
          <span className="bj-sw" aria-hidden="true" />
        </button>
      )}

      {aba !== 'pedido' && (
        <>
          {erro && (
            <p className="bj-erro" role="alert">
              {erro}
            </p>
          )}
          <Button
            type="button"
            className={cn('bj-rolar', aguardando && 'aguardando')}
            disabled={!pronto || aguardando || rolando}
            aria-live="polite"
            onClick={() => void rolar()}
          >
            {rotuloDoBotao}
          </Button>
        </>
      )}
    </>
  )
}
