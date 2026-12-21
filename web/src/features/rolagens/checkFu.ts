import type { Rolagem, TesteRolado, TraitDoCheck } from '@/lib/api/rolagens'
import { deDano } from '@/features/fichas/sistemas/fu/textos'

/**
 * O Check do Fabula Ultima (livro básico, p. 38 a 47). As mesmas contas estão na API
 * (`RPGuild.Application/Rolagens/CheckDoFabulaUltima.cs`), que grava o resultado com a rolagem:
 * mudou uma, mude a outra.
 */

/** Critical Success: os dois dados com o mesmo número, 6 ou mais. */
export const ehCritical = (a: number, b: number) => a === b && a >= 6

/** Fumble: os dois dados em 1. */
export const ehFumble = (a: number, b: number) => a === 1 && b === 1

/** Critical sempre passa, Fumble sempre falha; fora isso, o total precisa chegar à DL. */
export const passouNaDL = (a: number, b: number, total: number, dl: number) =>
  ehCritical(a, b) || (!ehFumble(a, b) && total >= dl)

export const DL_MAXIMA = 99

/** As Difficulty Levels do livro (p. 43). */
export const DLS_DO_LIVRO = [
  { valor: '7', rotulo: '7 Fácil' },
  { valor: '10', rotulo: '10 Normal' },
  { valor: '13', rotulo: '13 Difícil' },
  { valor: '16', rotulo: '16 Muito difícil' },
]

/** A DL digitada (1 a 99), ou undefined quando vazia ou inválida. */
export const lerDL = (texto: string) => {
  const n = Number.parseInt(texto, 10)
  return n >= 1 && n <= DL_MAXIMA ? n : undefined
}

/** O modificador situacional que o mestre dá (livro, p. 49), nos seletores da ficha e da bandeja. */
export const SITUACIONAIS = [
  { id: -2, rotulo: '−2', titulo: 'Situação desfavorável: −2 no resultado' },
  { id: 0, rotulo: 'NORMAL', titulo: 'Sem modificador situacional' },
  { id: 2, rotulo: '+2', titulo: 'Situação favorável: +2 no resultado' },
]

/** A fórmula do Check com o modificador situacional somado ao que ela já tem ("1d8+1d10+2"). */
export function comSituacional(formula: string, situacional: number) {
  const [, dados, mod] = /^(1d\d+\+1d\d+)([+-]\d+)?$/.exec(formula) ?? []
  if (!dados) return formula
  const total = Number(mod ?? 0) + situacional
  return total ? `${dados}${total > 0 ? '+' : '-'}${Math.abs(total)}` : dados
}

export const NOME_DO_TRAIT: Record<TraitDoCheck, string> = {
  identity: 'Identidade',
  theme: 'Tema',
  origin: 'Origem',
  extra: 'Traço 4',
}

type CheckFu = TesteRolado & {
  attributes: string[]
  highRoll: number
  critical: boolean
  fumble: boolean
}

/** A rolagem é um Check do Fabula Ultima com os valores visíveis para quem recebe. */
export const ehCheckFu = (t: TesteRolado | null | undefined): t is CheckFu =>
  !!t?.attributes && typeof t.highRoll === 'number'

/**
 * "Critical Success", "Fumble", "Passou", "Não passou" (no ataque, "Acertou" e "Errou"); vazio sem
 * DL num Check comum.
 */
export function resultadoDoCheck(c: CheckFu) {
  if (c.critical) return 'Sucesso crítico'
  if (c.fumble) return 'Falha crítica'
  if (c.passed == null) return ''
  if (c.weapon || c.spell) return c.passed ? 'Acertou' : 'Errou'
  return c.passed ? 'Passou' : 'Não passou'
}

/**
 * O dano do ataque ou do feitiço: "Rapier: 12 de dano physical (HR 6 + 6)". Feitiço sem dano: só o
 * nome. Vazio fora do ataque e do feitiço.
 */
export function textoDoDano(c: TesteRolado) {
  const w =
    c.weapon ??
    (c.spell?.total != null && c.spell.damageType
      ? {
          ...c.spell,
          damage: c.spell.damage ?? 0,
          damageType: c.spell.damageType,
          total: c.spell.total,
        }
      : null)
  if (!w && c.spell && c.highRoll != null) return `${c.spell.name} (RA ${c.highRoll})`
  if (!w || c.highRoll == null) return ''
  const n = w.damage ? ` ${w.damage > 0 ? '+' : '−'} ${Math.abs(w.damage)}` : ''
  const semHr = c.weapon?.noHighRoll
  const tipo = c.weapon?.untyped ? 'sem tipo (afinidades não contam)' : deDano(w.damageType)
  return `${w.name}: ${w.total} de dano ${tipo} (${semHr ? 'RA 0, duas armas' : `RA ${c.highRoll}`}${n})`
}

/** A dificuldade do Check: "DL 10"; no ataque, "Defense 9", "Lobo, Defense 9" ou "Lobo, Defense escondida". */
function textoDaDificuldade(c: CheckFu) {
  if (c.spell) return c.dl != null ? `Defesa Mágica ${c.dl}` : ''
  const alvo = c.attackTarget
  if (c.weapon) {
    const nome = c.weapon.magic ? 'Defesa Mágica' : 'Defesa'
    const defesa = c.dl != null ? `${nome} ${c.dl}` : alvo?.hidden ? `${nome} escondida` : ''
    return [alvo?.name, defesa].filter(Boolean).join(', ')
  }
  return c.dl != null ? `ND ${c.dl}` : ''
}

/**
 * A linha do alerta e do histórico: "Passou (DL 10) · HR 8 · Theme: Vingança · Bond com Valea +2".
 * Critical e Fumble lembram a Opportunity (livro, p. 41).
 */
export function textoDoCheck(c: CheckFu) {
  const resultado = resultadoDoCheck(c)
  const dl = textoDaDificuldade(c)
  return [
    resultado && dl ? `${resultado} (${dl})` : resultado || dl,
    c.weapon || c.spell ? textoDoDano(c) : `RA ${c.highRoll}`,
    textoDosAlvosDoFeitico(c),
    c.critical ? textoDaOportunidade(c) : '',
    c.fumble ? 'a oposição ganha uma oportunidade' : '',
    c.trait ? `${NOME_DO_TRAIT[c.trait.trait]}${c.trait.name ? `: ${c.trait.name}` : ''}` : '',
    c.bond ? `Laço${c.bond.name ? ` com ${c.bond.name}` : ''} +${c.bond.strength}` : '',
    c.rerolledBy ? 'rolado de novo' : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

/**
 * Feitiço contra alvos do conflito: "Atingiu Lobo (M. Defense 7), Golem · Não atingiu Orc". Critical
 * atinge todos; Fumble, nenhum.
 */
export function textoDosAlvosDoFeitico(c: TesteRolado) {
  const alvos = c.spellTargets
  if (!alvos?.length) return ''
  const nome = (a: (typeof alvos)[number]) =>
    a.magicDefense != null ? `${a.name} (Def. Mágica ${a.magicDefense})` : a.name
  const atingidos = alvos.filter((a) => a.hit).map(nome)
  const outros = alvos.filter((a) => !a.hit).map(nome)
  return [
    atingidos.length ? `Atingiu ${atingidos.join(', ')}` : '',
    outros.length ? `Não atingiu ${outros.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

/** As mesmas cores dos níveis do d100; sem DL, a cor do texto. */
export function classeDoCheck(c: CheckFu) {
  if (c.critical) return 'nv-critico'
  if (c.fumble) return 'nv-desastre'
  return c.passed == null ? undefined : c.passed ? 'nv-sucesso' : 'nv-fracasso'
}

/** Dá para invocar Trait ou Bond: um Check feito com ficha, sem Fumble e ainda não substituído. */
export const podeInvocar = (r: Rolagem) =>
  ehCheckFu(r.check) && !!r.character?.id && !r.check.fumble && !r.check.rerolledBy

/** Só um Bond por Check. */
export const podeInvocarBond = (r: Rolagem) => podeInvocar(r) && !r.check?.bond

export interface Oportunidade {
  /** A chave gravada na rolagem (`check.opportunity.choice`). Nunca mude. */
  id: string
  nome: string
  resumo: string
}

/**
 * As Opportunities do Critical (livro básico, p. 41; resumos nossos) e "Other", combinada com o mestre.
 * A mesma lista de ids está em `CheckDoFabulaUltima.Oportunidades` (API): mudou uma, mude a outra.
 */
export const OPORTUNIDADES: Oportunidade[] = [
  {
    id: 'afflict',
    nome: 'Aflição',
    resumo: 'Uma criatura fica atordoada, abalada, lenta ou fraca.',
  },
  {
    id: 'assess',
    nome: 'Avaliar',
    resumo: 'Descobre uma Vulnerabilidade ou um Traço de quem você vê.',
  },
  { id: 'bond', nome: 'Laço', resumo: 'Cria um Laço ou soma uma emoção a um que já tem.' },
  { id: 'unmask', nome: 'Desmascarar', resumo: 'Descobre os objetivos e motivos de uma criatura.' },
  { id: 'favor', nome: 'Favor', resumo: 'Ganha o apoio ou a admiração de alguém ou de um grupo.' },
  { id: 'information', nome: 'Informações', resumo: 'Percebe uma pista ou um detalhe útil.' },
  {
    id: 'lost-item',
    nome: 'Item Perdido',
    resumo: 'Um item é destruído, perdido, roubado ou largado.',
  },
  {
    id: 'faux-pas',
    nome: 'Mancada',
    resumo: 'Uma criatura da cena solta um comentário comprometedor.',
  },
  { id: 'progress', nome: 'Progresso', resumo: 'Marca ou apaga até duas seções de um relógio.' },
  {
    id: 'plot-twist',
    nome: 'Reviravolta!',
    resumo: 'Alguém ou algo à sua escolha aparece na cena.',
  },
  {
    id: 'advantage',
    nome: 'Vantagem',
    resumo: 'O próximo teste seu ou de um aliado à sua escolha ganha +4.',
  },
  { id: 'other', nome: 'Outra', resumo: 'Outra reviravolta, combinada com o mestre.' },
]

export const oportunidadePorId = (id: string | null | undefined) =>
  OPORTUNIDADES.find((o) => o.id === id)

/** "Opportunity: Afflict (Lobo fica slow)"; sem escolha, "ganha uma Opportunity". */
export function textoDaOportunidade(c: TesteRolado) {
  const o = c.opportunity
  if (!o) return 'ganha uma oportunidade'
  const nome = oportunidadePorId(o.choice)?.nome ?? o.choice
  return `Oportunidade: ${nome}${o.notes ? ` (${o.notes})` : ''}`
}

/** Dá para anotar a Opportunity: Critical feito com ficha e ainda não rolado de novo. */
export const podeAnotarOportunidade = (r: Rolagem) =>
  ehCheckFu(r.check) && !!r.character?.id && r.check.critical && !r.check.rerolledBy
