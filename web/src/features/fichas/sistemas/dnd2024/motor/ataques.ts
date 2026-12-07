import type { Efeito } from '@/lib/api/conteudo'
import type { Atributo, DadosDnd2024, TipoDeAtaque } from '../dados'
import { NOME_DO_ATRIBUTO } from '../textos'
import type { EfeitoDaRolagem, Numeros } from './numeros'

/**
 * O que ativações, itens, condições e ajustes mudam nos ataques e no dano (12.6, 12.12, 12.13).
 * Os ataques da ficha são digitados; o motor só sabe o que cada um é pelo `kind` e pelo `ability`
 * que o jogador marca. Sem a marca, o bônus com restrição vira lembrete e o resto entra.
 */

/** Os ajustes de "Ataque com arma" e "Dano com arma" como efeitos (valem também sem catálogo). */
export function efeitosDosAjustes(d: DadosDnd2024): EfeitoDaRolagem[] {
  return d.adjustments.flatMap((a) =>
    (a.target === 'attackRoll' || a.target === 'damageRoll') && a.value !== 0
      ? [
          {
            alvo: a.target,
            modo: 'bonus' as const,
            valor: a.value,
            origem: `Ajuste: ${a.source.trim() || 'manual'}`,
            quando: undefined,
            lado: 'self' as const,
          },
        ]
      : [],
  )
}

interface AtaqueDaFicha {
  kind?: TipoDeAtaque
  ability?: Atributo
}

type Casa = 'sim' | 'nao' | 'incerto'

/** O efeito vale para este ataque? (`incerto`: ele exige tipo ou atributo que o ataque não marcou.) */
function casa(e: EfeitoDaRolagem, a: AtaqueDaFicha): Casa {
  if (e.attackKind) {
    if (!a.kind) return 'incerto'
    const ok =
      e.attackKind === 'weapon'
        ? a.kind === 'melee' || a.kind === 'ranged'
        : e.attackKind === a.kind
    if (!ok) return 'nao'
  }
  if (e.abilities?.length) {
    if (!a.ability) return 'incerto'
    if (!e.abilities.includes(a.ability)) return 'nao'
  }
  return 'sim'
}

const NOME_DO_MODO: Partial<Record<Efeito['mode'], string>> = {
  advantage: 'Vantagem',
  disadvantage: 'Desvantagem',
  autoFail: 'Falha automática',
  autoCrit: 'Crítico automático',
  blocked: 'Bloqueado',
}

const dadoValido = (v: string | undefined): v is string => !!v && /^\d*d\d+$/i.test(v)

const sinal = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`)

/** O texto de um efeito como lembrete: "Vantagem em ataques de FOR · quando (Fúria)". */
function textoDoEfeito(e: EfeitoDaRolagem, restricao: string) {
  const modo =
    e.modo === 'bonus' || e.modo === 'penalty'
      ? e.valor !== undefined
        ? sinal(e.modo === 'penalty' ? -e.valor : e.valor)
        : `${e.modo === 'penalty' ? '−' : '+'}${e.dado ?? ''}`
      : (NOME_DO_MODO[e.modo] ?? e.modo)
  return `${modo}${e.quando ? `: ${e.quando}` : ''}${restricao} (${e.origem})`
}

const restricaoDe = (e: EfeitoDaRolagem) => {
  const partes = [
    e.abilities?.length ? e.abilities.map((a) => NOME_DO_ATRIBUTO[a].sigla).join(', ') : '',
    e.attackKind
      ? {
          melee: 'corpo a corpo',
          ranged: 'à distância',
          weapon: 'arma',
          spell: 'magia',
          unarmed: 'desarmado',
        }[e.attackKind]
      : '',
  ].filter(Boolean)
  return partes.length ? ` · só ${partes.join(' ')}` : ''
}

export interface BonusDoAtaque {
  /** A soma dos bônus numéricos (exaustão e ajustes inclusos), para somar ao acerto digitado. */
  bonus: number
  /** Dados extras do d20 ("+1d4", "-1d4"). */
  dados: string
  vantagens: string[]
  desvantagens: string[]
  falha: string[]
  /** Cada parte com a origem ("+2 · Fúria") e os lembretes, para a dica. */
  detalhes: string[]
}

/** O que muda o d20 de um ataque da ficha (ou de magia): bônus, dados, vantagens e desvantagens. */
export function bonusDoAtaque(
  n: Numeros,
  a: AtaqueDaFicha,
  opcoes: { semExaustao?: boolean } = {},
): BonusDoAtaque {
  const r: BonusDoAtaque = {
    bonus: 0,
    dados: '',
    vantagens: [],
    desvantagens: [],
    falha: [],
    detalhes: [],
  }
  const incertos: string[] = []
  for (const e of n.efeitosDeRolagem) {
    if (e.alvo !== 'attackRoll' || e.lado === 'against') continue
    const c = casa(e, a)
    if (c === 'nao') continue
    const restricao = restricaoDe(e)
    if (c === 'incerto') {
      incertos.push(`${textoDoEfeito(e, restricao)}: marque o tipo e o atributo do ataque`)
      continue
    }
    if (e.quando) {
      r.detalhes.push(`• ${textoDoEfeito(e, restricao)}`)
      continue
    }
    if (e.modo === 'advantage') r.vantagens.push(e.origem)
    else if (e.modo === 'disadvantage') r.desvantagens.push(e.origem)
    else if (e.modo === 'autoFail') r.falha.push(e.origem)
    else if ((e.modo === 'bonus' || e.modo === 'penalty') && e.valor !== undefined) {
      const v = e.modo === 'penalty' ? -e.valor : e.valor
      r.bonus += v
      r.detalhes.push(`${sinal(v)} · ${e.origem}`)
    } else if ((e.modo === 'bonus' || e.modo === 'penalty') && dadoValido(e.dado)) {
      const s = e.modo === 'penalty' ? '-' : '+'
      r.dados += `${s}${e.dado}`
      r.detalhes.push(`${s === '-' ? '−' : '+'}${e.dado} · ${e.origem}`)
    } else r.detalhes.push(`• ${textoDoEfeito(e, restricao)}`)
  }
  if (!opcoes.semExaustao && n.exaustao.penalidadeD20 > 0) {
    r.bonus -= n.exaustao.penalidadeD20
    r.detalhes.push(`−${n.exaustao.penalidadeD20} · Exaustão ${n.exaustao.nivel}`)
  }
  if (n.semTreinoEmArmadura) {
    if (a.ability === 'str' || a.ability === 'dex') r.desvantagens.push(n.semTreinoEmArmadura)
    else if (!a.ability)
      incertos.push(
        `Desvantagem em ataques de FOR ou DES (${n.semTreinoEmArmadura}): marque o atributo`,
      )
  }
  r.vantagens = [...new Set(r.vantagens)]
  r.desvantagens = [...new Set(r.desvantagens)]
  r.detalhes.push(...incertos.map((t) => `• ${t}`))
  return r
}

export interface DanoDoAtaque {
  /** O dano digitado mais os extras ("1d8+3+2+1d6"); vazio se o ataque não tem dano. */
  formula: string
  /** Cada extra e de onde vem ("+2 · Fúria", "+1d6 · Marca do Caçador (contra o alvo marcado)"). */
  extras: string[]
}

/** O dano de um ataque da ficha com os bônus de dano das ativações, itens e ajustes. */
export function danoDoAtaque(n: Numeros, a: AtaqueDaFicha & { damage: string }): DanoDoAtaque {
  const base = a.damage.trim()
  const extras: string[] = []
  let formula = base
  const lembretes: string[] = []
  for (const e of n.efeitosDeRolagem) {
    if (e.alvo !== 'damageRoll' || e.lado === 'against') continue
    const c = casa(e, a)
    if (c === 'nao') continue
    if (c === 'incerto') {
      lembretes.push(`• ${textoDoEfeito(e, restricaoDe(e))}: marque o tipo e o atributo do ataque`)
      continue
    }
    if (e.modo !== 'bonus' && e.modo !== 'penalty') continue
    // Com `when` (contra o alvo marcado, dano radiante extra) a ficha não sabe o alvo: o extra entra
    // no dano e a dica diz quando vale.
    const dica = e.quando ? ` (${e.quando.charAt(0).toLowerCase()}${e.quando.slice(1)})` : ''
    if (e.valor !== undefined) {
      const v = e.modo === 'penalty' ? -e.valor : e.valor
      if (v === 0) continue
      extras.push(`${sinal(v)} · ${e.origem}${dica}`)
      if (base) formula += v < 0 ? `-${Math.abs(v)}` : `+${v}`
    } else if (dadoValido(e.dado)) {
      const s = e.modo === 'penalty' ? '-' : '+'
      extras.push(`${s === '-' ? '−' : '+'}${e.dado} · ${e.origem}${dica}`)
      if (base) formula += `${s}${e.dado}`
    }
  }
  return { formula, extras: [...extras, ...lembretes] }
}

/**
 * O dano crítico (12.5): todos os dados da fórmula duas vezes (os dados extras também) e os
 * modificadores fixos uma vez só. Fórmula que passaria de 50 dados fica como está.
 */
export function dobrarDados(formula: string) {
  const dobrada = formula.replace(/(\d*)d(\d+)/gi, (_, qtd: string, lados: string) => {
    return `${(qtd ? Number(qtd) : 1) * 2}d${lados}`
  })
  const total = [...dobrada.matchAll(/(\d+)d\d+/gi)].reduce((t, m) => t + Number(m[1]), 0)
  return total > 50 || dobrada.length > 100 ? formula : dobrada
}
