import { Brain } from 'lucide-react'
import type { DadosCoc } from '../dados'
import { EdicaoDoMestre } from '../../../componentes/EdicaoDoMestre'
import { useMudarComoMestre } from '../../../componentes/edicao'
import { useEffect, useState, type ReactNode } from 'react'
import { formulaValida, perdaDeSanidadeValida } from '@/features/rolagens/formula'
import { nivelDaRolagem, sucesso } from '@/features/rolagens/niveis'
import { avisar } from '@/lib/avisos'
import { CampoNumerico, TextoLongo } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import { Rolavel } from '../../../componentes/Rolavel'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import type { TesteDaFicha } from '../../tipos'
import { danoDepoisDaArmadura } from '../combate'
import type { Estado } from '../dados'
import {
  corDaBarra,
  curar,
  custoDaRodadaConsciente,
  mythosPassouDaSanidade,
  diaDeRecuperacao,
  falhouMorrendo,
  limiteDaPerdaDoDia,
  limiteDoFerimentoGrave,
  medicina,
  novoDia,
  PERDA_QUE_PEDE_INT,
  perderSanidade,
  primeirosSocorros,
  pvAtual,
  pvMaximo,
  sanidadeAtual,
  sanidadeInicial,
  sanidadeMaxima,
  semanaDeRecuperacao,
  sofrerDano,
  valorDaPericia,
} from '../regras'
import { REGRA, useRegrasDoCoc } from '../regrasDaMesa'
import { testeDeCaracteristica, testeDeSanidade } from '../testes'
import { NOME_DO_ESTADO } from '../textos'
import { useCoc } from '../useCoc'
import { RecuperarSanidade } from './RecuperarSanidade'

/** Uma barra de atual / máximo (PV, Sanidade). */
function Barra({ atual, maximo, rotulo }: { atual: number; maximo: number; rotulo: string }) {
  const fracao = maximo > 0 ? Math.max(0, Math.min(1, atual / maximo)) : 0
  return (
    <div
      className="hp-barra"
      role="meter"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={maximo}
      aria-valuenow={atual}
    >
      <span
        className="hp-barra-pv"
        style={{ width: `${fracao * 100}%`, background: corDaBarra(atual, maximo) }}
      />
    </div>
  )
}

/** Os estados (marcar ou desmarcar), em pílulas. */
function Estados({ estados }: { estados: Estado[] }) {
  const { dados, mudarDados } = useCoc()
  const editavel = useEdicao()
  return (
    <div className="coc-estados">
      {estados.map((e) => (
        <button
          key={e}
          type="button"
          className="coc-estado"
          aria-pressed={dados.status[e]}
          title={NOME_DO_ESTADO[e].dica}
          disabled={!editavel}
          onClick={() => mudarDados({ status: { [e]: !dados.status[e] } })}
        >
          {NOME_DO_ESTADO[e].nome}
        </button>
      ))}
    </div>
  )
}

/** Um aviso no card (o mesmo da concentração do D&D), com os botões embaixo. */
function Aviso({ children, botoes }: { children: ReactNode; botoes?: ReactNode }) {
  return (
    <div className="cn-aviso" role="alert">
      <span>{children}</span>
      {botoes && <span className="cn-aviso-bt">{botoes}</span>}
    </div>
  )
}

function Link({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button type="button" className="bj-link" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  )
}

/** Uma rolagem simples pela ficha (dano recebido, PV recuperados, perda sem teste). */
const rolagemSimples = (key: string, label: string, formula: string): TesteDaFicha => ({
  categoria: 'other',
  key,
  label,
  formula,
  usaD20: false,
})

/** Número ou fórmula: o número vale como está; a fórmula é rolada pela ficha. */
const ehNumero = (texto: string) => /^\d+$/.test(texto.trim())

/**
 * Rolar pela ficha: o teste de CON (passou?) e as fórmulas (o total). Null: não rolou (bandeja
 * fechada para o jogador, erro).
 */
function useRolagensDaSaude() {
  const { dados } = useCoc()
  const { rolar } = useRolarNaFicha()
  const [rolando, setRolando] = useState(false)
  const comEspera = async <T,>(acao: () => Promise<T>) => {
    setRolando(true)
    try {
      return await acao()
    } finally {
      setRolando(false)
    }
  }
  /** O teste de CON: o nível de sucesso, ou null. */
  const testeDeCon = () =>
    comEspera(async () => {
      const r = await rolar(testeDeCaracteristica(dados, 'con'))
      return r ? nivelDaRolagem(r) : null
    })
  /** Uma fórmula ("1d3"): o total, ou null. Número puro não rola. */
  const total = (key: string, label: string, formula: string) =>
    ehNumero(formula)
      ? Promise.resolve(Number(formula))
      : comEspera(async () => {
          const r = await rolar(rolagemSimples(key, label, formula))
          return r?.total ?? null
        })
  return { rolando, testeDeCon, total }
}

// ---------------------------------------------------------------- PV

type AvisoDoDano = { estado: 'aberto' | 'consciente' | 'desmaiou' }

/** Dano recebido (valor ou fórmula) e cura direta. */
function DanoECura({ aoLesaoGrave }: { aoLesaoGrave: () => void }) {
  const { dados, mudarDados } = useCoc()
  const { rolando, total } = useRolagensDaSaude()
  const [texto, setTexto] = useState('1')
  /** Desconta a armadura do dano (só aparece com armadura na ficha). */
  const [comArmadura, setComArmadura] = useState(true)
  if (!useEdicao()) return null
  const armadura = dados.armor.points
  const valido = ehNumero(texto) || formulaValida(texto)

  const aplicar = async (tipo: 'dano' | 'cura') => {
    if (!valido) {
      avisar('Use um número ou uma fórmula, como 1d6 ou 1d8+2.', 'erro')
      return
    }
    const pontos = await total(
      tipo === 'dano' ? 'damageTaken' : 'healing',
      tipo === 'dano' ? 'Dano recebido' : 'PV recuperados',
      texto.trim(),
    )
    if (pontos == null) return
    if (tipo === 'cura') {
      mudarDados((d) => curar(d, pontos))
      return
    }
    const dano = armadura > 0 && comArmadura ? danoDepoisDaArmadura(dados, pontos) : pontos
    if (dano !== pontos) avisar(`Dano ${pontos}, menos ${armadura} da armadura: ${dano}.`)
    const resultado = sofrerDano(dados, dano)
    mudarDados((d) => sofrerDano(d, dano).remendo)
    if (resultado.grave && !resultado.morreu && !resultado.morrendo) aoLesaoGrave()
  }

  return (
    <div className="coc-dano">
      <input
        className="ed coc-dano-qtd num"
        aria-label="Dano ou cura (número ou fórmula)"
        title="Um número ou uma fórmula (1d6, 1d8+2)"
        value={texto}
        maxLength={30}
        aria-invalid={!valido || undefined}
        onChange={(e) => setTexto(e.target.value)}
      />
      <button
        type="button"
        className="coc-botao"
        disabled={rolando}
        onClick={() => void aplicar('cura')}
      >
        CURAR
      </button>
      <button
        type="button"
        className="coc-botao coc-botao-perigo"
        disabled={rolando}
        onClick={() => void aplicar('dano')}
      >
        DANO
      </button>
      {armadura > 0 && (
        <label className="coc-com-armadura" title={dados.armor.name || 'Armadura'}>
          <input
            type="checkbox"
            checked={comArmadura}
            onChange={(e) => setComArmadura(e.target.checked)}
          />
          −{armadura} armadura
        </label>
      )}
    </div>
  )
}

/** Os avisos de saúde: lesão grave (teste de CON para não desmaiar), morrendo, estabilizado, morto. */
function AvisosDeSaude({
  lesao,
  setLesao,
}: {
  lesao: AvisoDoDano | null
  setLesao: (a: AvisoDoDano | null) => void
}) {
  const { dados, mudarDados, ficha } = useCoc()
  const editavel = useEdicao()
  const { rolando, testeDeCon, total } = useRolagensDaSaude()
  const { tem } = useRegrasDoCoc(ficha.campaignId)
  const { status } = dados
  // Regra opcional (p. 125): fica de pé gastando Sorte, 1, 2, 4, 8... por rodada.
  const sorteConsciente = tem(REGRA.sorteConsciente) && tem(REGRA.gastarSorte)
  const custo = custoDaRodadaConsciente(dados)
  const ficarDePe = () =>
    mudarDados((d) => ({
      luck: { current: Math.max(0, d.luck.current - custoDaRodadaConsciente(d)) },
      status: { unconscious: false, luckRounds: d.status.luckRounds + 1 },
    }))
  const desmaiar = () => mudarDados({ status: { unconscious: true, luckRounds: 0 } })

  const conDaLesao = async () => {
    const nivel = await testeDeCon()
    if (!nivel) return
    const passou = sucesso(nivel)
    setLesao({ estado: passou ? 'consciente' : 'desmaiou' })
    if (!passou) mudarDados({ status: { unconscious: true } })
  }
  const conMorrendo = async () => {
    const nivel = await testeDeCon()
    if (nivel && !sucesso(nivel)) mudarDados((d) => falhouMorrendo(d))
  }
  const deuMedicina = async () => {
    const pontos = await total('healing', 'Medicina · PV recuperados', '1d3')
    if (pontos != null) mudarDados((d) => medicina(d, pontos))
  }

  if (status.dead)
    return (
      <Aviso>
        <b>Morto.</b> Se foi engano, desmarque &quot;Morto&quot; abaixo.
      </Aviso>
    )
  if (status.dying && !status.stabilized)
    return (
      <Aviso
        botoes={
          editavel && (
            <>
              <Link disabled={rolando} onClick={() => void conMorrendo()}>
                Rolar CON da rodada
              </Link>
              <Link onClick={() => mudarDados((d) => primeirosSocorros(d))}>
                Primeiros Socorros deram certo
              </Link>
            </>
          )
        }
      >
        <b>Morrendo.</b> Teste de CON ao fim de cada rodada: falhar mata. Só Primeiros Socorros
        estabilizam.
      </Aviso>
    )
  if (status.dying)
    return (
      <Aviso
        botoes={
          editavel && (
            <>
              <Link disabled={rolando} onClick={() => void conMorrendo()}>
                Rolar CON da hora
              </Link>
              <Link disabled={rolando} onClick={() => void deuMedicina()}>
                Medicina deu certo (+1D3)
              </Link>
            </>
          )
        }
      >
        <b>Estabilizado</b> com 1 PV temporário. Teste de CON a cada hora: falhar volta a morrer.
        Medicina tira o &quot;morrendo&quot;.
      </Aviso>
    )
  if (sorteConsciente && status.luckRounds > 0 && !status.unconscious)
    return (
      <Aviso
        botoes={
          editavel && (
            <>
              <Link disabled={dados.luck.current < custo} onClick={ficarDePe}>
                Gastar {custo} de Sorte
              </Link>
              <Link onClick={desmaiar}>Desmaiou</Link>
              <Link onClick={() => mudarDados({ status: { luckRounds: 0 } })}>Saiu do perigo</Link>
            </>
          )
        }
      >
        <b>De pé com Sorte</b> ({status.luckRounds}ª rodada). No começo da próxima rodada, ficar de
        pé custa {custo} de Sorte (tem {dados.luck.current}).
      </Aviso>
    )
  if (!lesao) return null
  return (
    <Aviso
      botoes={
        <>
          {lesao.estado === 'aberto' && editavel && (
            <Link disabled={rolando} onClick={() => void conDaLesao()}>
              {rolando ? 'Rolando…' : 'Rolar CON'}
            </Link>
          )}
          {lesao.estado === 'desmaiou' && editavel && sorteConsciente && status.unconscious && (
            <Link
              disabled={dados.luck.current < 1}
              onClick={() => {
                ficarDePe()
                setLesao(null)
              }}
            >
              Gastar 1 de Sorte e ficar consciente
            </Link>
          )}
          <Link onClick={() => setLesao(null)}>
            {lesao.estado === 'aberto' ? 'Dispensar' : 'Fechar'}
          </Link>
        </>
      }
    >
      {lesao.estado === 'aberto' ? (
        <>
          <b>Lesão grave:</b> o investigador cai no chão. Teste de CON para não desmaiar.
        </>
      ) : lesao.estado === 'consciente' ? (
        <>Passou no teste de CON: continua consciente, caído no chão.</>
      ) : (
        <>Falhou no teste de CON: desmaiou.</>
      )}
    </Aviso>
  )
}

/** Cuidados e o tempo passando: Primeiros Socorros, Medicina, um dia e uma semana de descanso. */
function Recuperacao() {
  const { dados, mudarDados } = useCoc()
  const { rolando, testeDeCon, total } = useRolagensDaSaude()
  if (!useEdicao() || dados.status.dead || dados.status.dying) return null
  const ferido = pvAtual(dados) < pvMaximo(dados)

  const deuMedicina = async () => {
    const pontos = await total('healing', 'Medicina · PV recuperados', '1d3')
    if (pontos != null) mudarDados((d) => medicina(d, pontos))
  }
  const fimDaSemana = async () => {
    const nivel = await testeDeCon()
    if (!nivel || !sucesso(nivel)) return
    const extremo = nivel === 'extreme' || nivel === 'critical'
    const pontos = await total('healing', 'Recuperação · PV', extremo ? '2d3' : '1d3')
    if (pontos != null) mudarDados((d) => semanaDeRecuperacao(d, extremo, pontos))
  }

  return (
    <div className="coc-cuidados">
      <span className="lb">
        Cuidados
        <DicaInfo texto="Primeiros Socorros e Medicina: marque quando o teste de quem cuidou deu certo. Sem lesão grave, recupera 1 PV por dia. Com ela, o teste de CON é no fim de cada semana (o seletor de dados de bônus e de penalidade vale para ele)." />
      </span>
      <span className="cn-aviso-bt">
        <Link disabled={!ferido} onClick={() => mudarDados((d) => primeirosSocorros(d))}>
          Primeiros Socorros (+1)
        </Link>
        <Link disabled={!ferido || rolando} onClick={() => void deuMedicina()}>
          Medicina (+1D3)
        </Link>
        {dados.status.majorWound ? (
          <Link disabled={rolando} onClick={() => void fimDaSemana()}>
            Fim da semana: CON
          </Link>
        ) : (
          <Link disabled={!ferido} onClick={() => mudarDados((d) => diaDeRecuperacao(d))}>
            Passou um dia (+1)
          </Link>
        )}
      </span>
    </div>
  )
}

export function PontosDeVida() {
  const { dados } = useCoc()
  const mudarMestre = useMudarComoMestre<DadosCoc>()
  const [lesao, setLesao] = useState<AvisoDoDano | null>(null)
  const max = pvMaximo(dados)
  const atual = pvAtual(dados)
  return (
    <div className="coc-medidor">
      <div className="coc-medidor-num num">
        <EdicaoDoMestre>
          <CampoNumerico
            className="coc-atual"
            style={{ color: corDaBarra(atual, max) }}
            rotulo="PV atuais"
            valor={atual}
            min={0}
            max={999}
            aoMudar={(v) => mudarMestre({ hp: { current: v } })}
          />
        </EdicaoDoMestre>
        <span className="coc-de">/ {max}</span>
      </div>
      <Barra atual={atual} maximo={max} rotulo="Pontos de vida" />
      <span className="fx-pq">
        Lesão grave: {limiteDoFerimentoGrave(dados)} ou mais de dano de uma vez. Mais de {max} mata.
      </span>
      <DanoECura aoLesaoGrave={() => setLesao({ estado: 'aberto' })} />
      <AvisosDeSaude lesao={lesao} setLesao={setLesao} />
      <Recuperacao />
      <Estados estados={['majorWound', 'unconscious', 'dying', 'dead']} />
    </div>
  )
}

// ---------------------------------------------------------------- Sanidade

/** A perda de Sanidade: com teste ("1/1d6") ou direto, sem teste ("1d6", "3"). */
function PerdaDeSanidade() {
  const { dados, mudarDados } = useCoc()
  const { rolar } = useRolarNaFicha()
  const [perda, setPerda] = useState('')
  const [rolando, setRolando] = useState(false)
  if (!useEdicao()) return null
  const texto = perda.trim()
  const comTeste = perdaDeSanidadeValida(texto)
  const semTeste = ehNumero(texto) || (!texto.includes('/') && formulaValida(texto))

  const testar = async () => {
    setRolando(true)
    try {
      const r = await rolar({ ...testeDeSanidade(dados), perdaDeSanidade: texto })
      if (r) setPerda('')
    } finally {
      setRolando(false)
    }
  }

  /** Perde sem teste (tomos, feitiços): rola a fórmula e, com 5 ou mais, o teste de INT. */
  const perderDireto = async () => {
    setRolando(true)
    try {
      let pontos = Number(texto)
      if (!ehNumero(texto)) {
        const r = await rolar(rolagemSimples('sanityLoss', 'Perda de Sanidade', texto))
        if (r?.total == null) return
        pontos = r.total
      }
      let entendeu = false
      if (pontos >= PERDA_QUE_PEDE_INT) {
        const r = await rolar(testeDeCaracteristica(dados, 'int'))
        const nivel = r ? nivelDaRolagem(r) : null
        entendeu = !!nivel && sucesso(nivel)
      }
      mudarDados((d) => perderSanidade(d, pontos, { entendeu }))
      setPerda('')
    } finally {
      setRolando(false)
    }
  }

  return (
    <div className="coc-perda">
      <input
        className="ed coc-perda-campo num"
        aria-label="Perda de Sanidade"
        title="Com teste: sucesso/fracasso (1/1d6). Sem teste: um número ou uma fórmula (1d6)."
        placeholder="1/1d6"
        maxLength={40}
        value={perda}
        aria-invalid={(!!texto && !comTeste && !semTeste) || undefined}
        onChange={(e) => setPerda(e.target.value)}
      />
      <button
        type="button"
        className="coc-botao"
        disabled={rolando || !comTeste}
        title="Teste de Sanidade com esta perda"
        onClick={() => void testar()}
      >
        TESTE DE SAN
      </button>
      <button
        type="button"
        className="coc-botao coc-botao-perigo"
        disabled={rolando || !semTeste}
        title="Perde sem teste (tomos, feitiços)"
        onClick={() => void perderDireto()}
      >
        PERDER
      </button>
    </div>
  )
}

/** Os avisos de insanidade, com o botão de quando ela passa. */
function AvisosDeInsanidade() {
  const { dados, mudarDados } = useCoc()
  const editavel = useEdicao()
  const { status } = dados
  const desligar = (e: Estado) => mudarDados({ status: { [e]: false } })
  return (
    <>
      {status.permanentInsanity && (
        <Aviso>
          <b>Insanidade permanente.</b> Sanidade em 0: o investigador deixa de ser jogável.
        </Aviso>
      )}
      {status.indefiniteInsanity && (
        <Aviso
          botoes={
            editavel && <Link onClick={() => desligar('indefiniteInsanity')}>Recuperou-se</Link>
          }
        >
          <b>Insanidade indefinida.</b> Um surto de loucura agora; depois, meses de insanidade
          latente, até o tratamento.
        </Aviso>
      )}
      {status.temporaryInsanity && (
        <Aviso
          botoes={editavel && <Link onClick={() => desligar('temporaryInsanity')}>Passou</Link>}
        >
          <b>Insanidade temporária.</b> Um surto de loucura agora; depois, 1D10 horas de insanidade
          latente.
        </Aviso>
      )}
    </>
  )
}

export function Sanidade() {
  const { dados, mudarDados, ficha } = useCoc()
  const mudarMestre = useMudarComoMestre<DadosCoc>()
  const editavel = useEdicao()
  const { tem } = useRegrasDoCoc(ficha.campaignId)
  // Calejado pelo Mythos (regra opcional, p. 169): marca sozinho quando o Mythos passa da Sanidade.
  const calejar =
    editavel && tem(REGRA.calejado) && !dados.status.mythosHardened && mythosPassouDaSanidade(dados)
  useEffect(() => {
    if (calejar) mudarDados({ status: { mythosHardened: true } })
  }, [calejar, mudarDados])
  const max = sanidadeMaxima(dados)
  const atual = sanidadeAtual(dados)
  const inicial = sanidadeInicial(dados)
  const mythos = valorDaPericia(dados, 'cthulhuMythos')
  const limite = limiteDaPerdaDoDia(dados)
  return (
    <div className="coc-medidor">
      <div className="coc-medidor-num num">
        <Rolavel teste={testeDeSanidade(dados)} className="coc-rolar-san">
          <Brain aria-hidden="true" size={18} strokeWidth={1.8} />
        </Rolavel>
        <EdicaoDoMestre>
          <CampoNumerico
            className="coc-atual"
            style={{ color: corDaBarra(atual, max) }}
            rotulo="Sanidade atual"
            valor={atual}
            min={0}
            max={99}
            aoMudar={(v) => mudarMestre({ sanity: { current: Math.min(v, max) } })}
          />
        </EdicaoDoMestre>
        <span className="coc-de" title={`Máxima: 99 − Mythos de Cthulhu (${mythos})`}>
          / {max}
        </span>
      </div>
      <Barra atual={atual} maximo={max} rotulo="Sanidade" />
      <div className="coc-linhas num">
        <span>
          <span className="lb">Inicial</span>
          <CampoNumerico
            rotulo="Sanidade inicial"
            valor={inicial}
            min={0}
            max={99}
            aoMudar={(v) => mudarDados({ sanity: { starting: v } })}
          />
        </span>
        <span>
          <span className="lb">
            Hoje
            <DicaInfo
              texto={`Perder ${limite} ou mais no mesmo dia de jogo (um quinto da Sanidade do começo do dia) causa insanidade indefinida. O mestre diz quando o dia acaba: aí, "Novo dia".`}
            />
          </span>
          <b className={dados.sanity.lossToday >= limite ? 'coc-limite' : undefined}>
            {dados.sanity.lossToday ? `−${dados.sanity.lossToday}` : 0} de {limite}
          </b>
        </span>
        {editavel && (
          <span>
            <button
              type="button"
              className="bj-link coc-novo-dia"
              disabled={!dados.sanity.lossToday && dados.sanity.dayStart == null}
              onClick={() => mudarDados(novoDia())}
            >
              Novo dia
            </button>
          </span>
        )}
      </div>
      <PerdaDeSanidade />
      {dados.status.mythosHardened && (
        <Aviso
          botoes={
            editavel && (
              <Link onClick={() => mudarDados({ status: { mythosHardened: false } })}>
                Desmarcar
              </Link>
            )
          }
        >
          <b>Calejado pelo Mythos.</b> Toda perda de Sanidade cai pela metade, para sempre.
        </Aviso>
      )}
      <AvisosDeInsanidade />
      <Estados estados={['temporaryInsanity', 'indefiniteInsanity', 'permanentInsanity']} />
      <div className="coc-surtos">
        <span className="lb">Surtos e delírios</span>
        <TextoLongo
          rotulo="Surtos e delírios"
          placeholder="O que aconteceu em cada surto, delírios. Fobias e manias ficam nos antecedentes."
          valor={dados.sanity.episodes}
          aoMudar={(v) => mudarDados({ sanity: { episodes: v } })}
        />
      </div>
      <RecuperarSanidade />
    </div>
  )
}
