import { useState } from 'react'
import { formulaValida } from '@/features/rolagens/formula'
import type { Area, Ativacao, Efeito } from '@/lib/api/conteudo'
import { cn } from '@/lib/utils'
import type { TesteDaFicha } from '../../tipos'
import { useEdicao } from '../../../componentes/edicao'
import { BotaoDeRolar } from '../../../componentes/Rolavel'
import { ATRIBUTOS, type Atributo } from '../dados'
import { peloNivel, type AtivacaoDaFicha, type Numeros } from '../motor'
import { NOME_DO_ATRIBUTO, NOME_DO_TIPO_DE_DANO } from '../textos'
import { useDnd } from '../useDnd'
import {
  NOME_DA_ACAO,
  planoDeCusto,
  textoDaDuracao,
  textoDoCusto,
  textoDoFim,
  type PlanoDeCusto,
} from './regras'
import { useUso } from './useUso'

/** As ações com ativação (Fúria, Escudo Arcano, o item): liga e desliga, custo, efeitos e informações. */

const ALVO: Record<Efeito['target'], string> = {
  ac: 'CA',
  attackRoll: 'jogadas de ataque',
  damageRoll: 'dano',
  abilityCheck: 'testes de atributo',
  savingThrow: 'salvaguardas',
  d20Test: 'testes de d20',
  initiative: 'iniciativa',
  speed: 'deslocamento',
  hpMax: 'PV máximos',
  abilityScore: 'atributo',
  spellAttack: 'ataque de magia',
  spellSaveDc: 'CD de magia',
  passive: 'valores passivos',
  sense: 'sentido',
  damageTaken: 'dano sofrido',
  conditionImmunity: 'condição',
  concentration: 'concentração',
  actions: 'ações',
  speech: 'fala',
  critical: 'crítico',
  carryingCapacity: 'carga',
  hitPointDice: 'dados de vida',
}

const MODO: Partial<Record<Efeito['mode'], string>> = {
  advantage: 'Vantagem em',
  disadvantage: 'Desvantagem em',
  autoFail: 'Falha automática em',
  autoCrit: 'Crítico automático em',
  resistance: 'Resistência a',
  immunity: 'Imunidade a',
  vulnerability: 'Vulnerabilidade a',
  set: 'Vira',
  setMin: 'No mínimo',
  reduce: 'Reduz',
  blocked: 'Bloqueado',
  ends: 'Encerra',
  multiply: 'Multiplica',
}

/** Alvos que o motor soma na ficha quando a ativação está ligada (o resto é lembrete). */
const ALVOS_DO_MOTOR: Efeito['target'][] = [
  'ac',
  'speed',
  'hpMax',
  'abilityScore',
  'savingThrow',
  'abilityCheck',
  'd20Test',
  'initiative',
  'passive',
  'sense',
  'spellAttack',
  'spellSaveDc',
]
const MODOS_NUMERICOS: Efeito['mode'][] = ['bonus', 'penalty', 'set', 'setMin', 'multiply']
const MODOS_DE_DEFESA: Efeito['mode'][] = ['resistance', 'immunity', 'vulnerability']

const numerico = (v: Efeito['value']) =>
  typeof v === 'number' || (typeof v === 'object' && v !== null) || /^\d+(\.\d+)?$/.test(String(v))

const ALVOS_DE_D20: Efeito['target'][] = [
  'abilityCheck',
  'savingThrow',
  'd20Test',
  'initiative',
  'attackRoll',
  'spellAttack',
]
const ehDado = (v: Efeito['value']) => typeof v === 'string' && /^\d*d\d+$/i.test(v)

/**
 * O efeito entra na ficha ou na rolagem (senão é só lembrete): números e defesas no motor;
 * vantagem, desvantagem, falha automática e dados nos d20; bônus de ataque e de dano nas rolagens
 * dos ataques (o dano com `when` entra com a condição como dica).
 */
function aplicaNoMotor(e: Efeito) {
  if (e.side === 'against') return false
  const bonus = e.mode === 'bonus' || e.mode === 'penalty'
  if (e.target === 'damageRoll') return bonus && (numerico(e.value) || ehDado(e.value))
  if (e.when) return false
  if (e.target === 'damageTaken' || e.target === 'conditionImmunity')
    return MODOS_DE_DEFESA.includes(e.mode)
  if (ALVOS_DE_D20.includes(e.target)) {
    if (e.mode === 'advantage' || e.mode === 'disadvantage' || e.mode === 'autoFail') return true
    if (bonus && ehDado(e.value)) return true
  }
  return (
    (ALVOS_DO_MOTOR.includes(e.target) || e.target === 'attackRoll') &&
    MODOS_NUMERICOS.includes(e.mode) &&
    numerico(e.value)
  )
}

function textoDoValor(v: Efeito['value']) {
  if (v === undefined) return ''
  if (typeof v === 'object')
    return 'counter' in v
      ? 'valor da tabela da classe'
      : `mod. ${NOME_DO_ATRIBUTO[v.ability].sigla} (mín. ${v.min})`
  return String(v)
}

/** "+5 em CA", "Resistência a dano sofrido: contundente, cortante (FOR)". */
function textoDoEfeito(e: Efeito) {
  const v = textoDoValor(e.value)
  const quem = e.abilities?.length
    ? ` (${e.abilities.map((a) => NOME_DO_ATRIBUTO[a].sigla).join(', ')})`
    : ''
  const tipos = e.damageTypes?.length
    ? `: ${e.damageTypes.map((t) => NOME_DO_TIPO_DE_DANO[t] ?? t).join(', ')}`
    : e.target === 'conditionImmunity' && v
      ? `: ${v}`
      : ''
  const contra = e.side === 'against' ? ' contra você' : ''
  const comValor =
    e.mode === 'bonus'
      ? `+${v} em`
      : e.mode === 'penalty'
        ? `−${v} em`
        : e.mode === 'set' || e.mode === 'setMin' || e.mode === 'multiply'
          ? `${MODO[e.mode]} ${v}`
          : (MODO[e.mode] ?? e.mode)
  const alvo =
    e.mode === 'set' || e.mode === 'setMin' || e.mode === 'multiply'
      ? ` (${ALVO[e.target]})`
      : ` ${ALVO[e.target]}`
  return `${comValor}${alvo}${quem}${tipos}${contra}${e.when ? ` · ${e.when}` : ''}`
}

/** A CD de uma salvaguarda da ativação ("8+con+prof"), ou o texto como veio. */
function cdDaSalvaguarda(dc: number | string, n: Numeros) {
  if (typeof dc === 'number') return dc
  let total = 0
  for (const parte of dc.split('+').map((x) => x.trim().toLowerCase())) {
    if (/^\d+$/.test(parte)) total += Number(parte)
    else if (parte === 'prof') total += n.proficiencia.valor
    else if ((ATRIBUTOS as readonly string[]).includes(parte))
      total += n.atributos[parte as Atributo].mod
    else return dc
  }
  return total
}

const textoDaArea = (a: Area) => {
  const nome: Record<Area['shape'], string> = {
    cone: 'Cone',
    cube: 'Cubo',
    cylinder: 'Cilindro',
    emanation: 'Emanação',
    line: 'Linha',
    sphere: 'Esfera',
    square: 'Quadrado',
    circle: 'Círculo',
  }
  const tam = String(a.sizeMeters).replace('.', ',')
  return `${nome[a.shape]} de ${tam} m${a.widthMeters ? ` × ${String(a.widthMeters).replace('.', ',')} m` : ''}`
}

/** O dano que a ativação rola (Arma de Sopro), se tem dado. */
function danoDaAtivacao(a: Ativacao, nivel: number): { formula: string; tipo: string } | null {
  const d = a.damage
  if (!d) return null
  const formula = d.dice ?? peloNivel(d.byCharacterLevel, nivel)
  if (!formula) return null
  const tipo =
    d.type === 'fromSubspecies' ? 'do ancestral' : (NOME_DO_TIPO_DE_DANO[d.type] ?? d.type)
  return { formula, tipo }
}

/** A informação da ativação (custo, duração, quando acaba, efeitos, dano, salvaguarda, área). */
function Detalhes({ a, n }: { a: AtivacaoDaFicha; n: Numeros }) {
  const ativ = a.ativacao
  const custo = textoDoCusto(ativ, n)
  const duracao = textoDaDuracao(ativ)
  const dano = danoDaAtivacao(ativ, n.nivel)
  const teste: TesteDaFicha | null =
    dano && formulaValida(dano.formula)
      ? {
          categoria: 'damage',
          key: ativ.id,
          label: `Dano · ${a.nome}`,
          formula: dano.formula,
          usaD20: false,
        }
      : null
  const linhas = [
    custo && `Custo: ${custo}.`,
    ativ.concentration && 'Exige concentração.',
    duracao && `Duração: ${duracao} (sem contagem de tempo na ficha).`,
    textoDoFim(ativ),
    ativ.reactionTrigger && `Gatilho: ${ativ.reactionTrigger}.`,
    ativ.save &&
      `Salvaguarda de ${NOME_DO_ATRIBUTO[ativ.save.ability].sigla}, CD ${cdDaSalvaguarda(ativ.save.dc, n)}.`,
    ativ.area?.length && `Área: ${ativ.area.map(textoDaArea).join(' ou ')}.`,
    ativ.tempHp !== undefined &&
      'Dá PV temporários ao ligar (fica o maior entre o atual e o novo).',
  ].filter((l): l is string => !!l)
  return (
    <>
      {linhas.map((l) => (
        <span key={l} className="fx-pq">
          {l}
        </span>
      ))}
      {ativ.effects?.length ? (
        <ul className="at-ef">
          {ativ.effects.map((e, i) => (
            <li key={i} className={aplicaNoMotor(e) ? undefined : 'fx-pq'}>
              {textoDoEfeito(e)}
              {!aplicaNoMotor(e) && ' (lembrete)'}
            </li>
          ))}
        </ul>
      ) : null}
      {dano && (
        <span className="fx-com-dado">
          <span className="fx-pq">
            Dano: {dano.formula} {dano.tipo}
          </span>
          <BotaoDeRolar teste={teste} />
        </span>
      )}
    </>
  )
}

/** Uma ação com ativação: o interruptor, o que ela custa e o que ela faz. */
export function AtivacaoLinha({ a }: { a: AtivacaoDaFicha }) {
  const { dados: d } = useDnd()
  const editavel = useEdicao()
  const { n, nomeDaConcentracao, ligar, desligar } = useUso()
  const [aviso, setAviso] = useState<string | null>(null)
  const [pendente, setPendente] = useState<{
    plano: PlanoDeCusto
    conflito: boolean
    nivel: number
  } | null>(null)
  const ativ = a.ativacao

  const tentar = () => {
    setAviso(null)
    const plano = planoDeCusto(ativ, d, n)
    if (plano.tipo === 'impossivel') {
      setAviso(plano.motivo)
      return
    }
    const conflito = !!(ativ.concentration || ativ.blocksConcentration) && !!d.concentration
    if (plano.tipo === 'espaco' || conflito) {
      setPendente({
        plano,
        conflito,
        nivel: plano.tipo === 'espaco' ? (plano.niveis[0] ?? 0) : 0,
      })
      return
    }
    ligar(a, plano)
  }

  const confirmar = () => {
    if (!pendente) return
    ligar(a, pendente.plano, pendente.plano.tipo === 'espaco' ? pendente.nivel : undefined)
    setPendente(null)
  }

  return (
    <div className={cn('at-lin', a.ligada && 'ligada')}>
      <div className="at-cab">
        <span>
          <b>{a.nome}</b>{' '}
          <span className="fx-pq">
            {a.origem} · {NOME_DA_ACAO[ativ.action]}
          </span>
        </span>
        {a.via === 'magia' ? (
          a.ligada ? (
            <button
              type="button"
              className="bj-chip"
              aria-pressed
              disabled={!editavel}
              onClick={() => desligar(a)}
            >
              ENCERRAR
            </button>
          ) : (
            <span className="fx-pq">conjure a magia</span>
          )
        ) : (
          <button
            type="button"
            className="bj-chip"
            aria-pressed={a.ligada}
            disabled={!editavel}
            aria-label={`${a.ligada ? 'Desligar' : 'Ligar'} ${a.nome}`}
            onClick={() => (a.ligada ? desligar(a) : tentar())}
          >
            {a.ligada ? 'LIGADA' : 'LIGAR'}
          </button>
        )}
      </div>
      <Detalhes a={a} n={n} />
      {aviso && <span className="fx-pq text-vinho">{aviso}</span>}
      {pendente && (
        <div className="at-pend" role="group" aria-label={`Ligar ${a.nome}`}>
          {pendente.conflito && (
            <p>
              Encerrar a concentração em <b>{nomeDaConcentracao}</b> para ligar {a.nome}?
            </p>
          )}
          {pendente.plano.tipo === 'espaco' && (
            <>
              <p className="lb">Espaço de magia que vai gastar</p>
              <div className="bj-chips" role="group" aria-label="Espaço de magia">
                {pendente.plano.niveis.map((nv) => (
                  <button
                    key={nv}
                    type="button"
                    className="bj-chip"
                    aria-pressed={pendente.nivel === nv}
                    onClick={() => setPendente({ ...pendente, nivel: nv })}
                  >
                    Nível {nv}
                  </button>
                ))}
                {pendente.plano.pacto !== undefined && (
                  <button
                    type="button"
                    className="bj-chip"
                    aria-pressed={pendente.nivel === 0}
                    onClick={() => setPendente({ ...pendente, nivel: 0 })}
                  >
                    Pacto (nível {pendente.plano.pacto})
                  </button>
                )}
              </div>
            </>
          )}
          <div className="at-pend-bt">
            <button type="button" className="bj-link" onClick={() => setPendente(null)}>
              Cancelar
            </button>
            <button type="button" className="bj-link" onClick={confirmar}>
              <b>Ligar</b>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
