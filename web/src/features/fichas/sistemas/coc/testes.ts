import type { Rolagem } from '@/lib/api/rolagens'
import { comNivel, sucesso } from '@/features/rolagens/niveis'
import type { Remendo } from '../../remendo'
import type { TesteDaFicha } from '../tipos'
import {
  CARACTERISTICAS,
  PERICIAS,
  type Arma,
  type Caracteristica,
  type DadosCoc,
  type Feitico,
  type Pericia,
} from './dados'
import { DESARMADO } from './armas'
import {
  custosDoFeitico,
  dificuldadeDoAtaque,
  ehArmaDeFogo,
  extrasDoAtaque,
  formulaDoDano,
  formulaDosCustos,
  municaoAtual,
  pagarConjuracao,
  periciaDaArma,
  periciaDoAtaque,
  SEM_AJUSTES,
  usaMunicao,
  type AjustesDoAtaque,
  type Faixa,
  type TipoDeDano,
} from './combate'
import {
  perderSanidade,
  sanidadeAtual,
  trio,
  valorDaOutraPericia,
  valorDaPericia,
  type Trio,
} from './regras'
import { NOME_DA_CARACTERISTICA, NOME_DA_PERICIA, nomeDaOutraPericia } from './textos'

/**
 * O que a ficha de Call of Cthulhu rola: tudo é um d100 contra o valor (`alvo`). O servidor grava o
 * nível de sucesso com a rolagem; os dados de bônus e de penalidade vêm do seletor do painel
 * ROLAGENS (ou da bandeja). As chaves de perícia e característica são as do `data` (o pedido de
 * teste do mestre compara `type` e `key`); Sorte e Sanidade têm categoria própria (`luck` e
 * `sanity`), que não se força nem aceita Sorte gasta.
 */

const d100 = (
  categoria: TesteDaFicha['categoria'],
  key: string,
  label: string,
  t: Trio,
): TesteDaFicha => ({
  categoria,
  key,
  label,
  formula: '1d100',
  usaD20: false,
  alvo: t.valor,
  detalhes: [
    `Normal: ${t.valor} ou menos`,
    `Difícil: ${t.metade} ou menos`,
    `Extremo: ${t.quinto} ou menos`,
  ],
})

export const testeDeCaracteristica = (d: DadosCoc, c: Caracteristica) =>
  d100('ability', c, NOME_DA_CARACTERISTICA[c].nome, trio(d.characteristics[c]))

export const testeDePericia = (d: DadosCoc, p: Pericia): TesteDaFicha => ({
  ...d100('skill', p, NOME_DA_PERICIA[p], trio(valorDaPericia(d, p))),
  ...(p === 'dodge'
    ? { combate: 'esquiva' as const }
    : p === 'fightingBrawl'
      ? { combate: 'luta' as const }
      : {}),
})

export const testeDeOutraPericia = (d: DadosCoc, id: string): TesteDaFicha | null => {
  const o = d.otherSkills.find((x) => x.id === id)
  if (!o) return null
  return {
    ...d100('skill', o.id, nomeDaOutraPericia(o.group, o.name), trio(valorDaOutraPericia(o))),
    ...(o.group === 'fighting' ? { combate: 'luta' as const } : {}),
  }
}

/** A arma "Desarmado" (sempre na ficha) com o id fixo. */
export const ARMA_DESARMADO: Arma = { id: 'desarmado', ...DESARMADO }

/** As armas da ficha, com o Desarmado na frente. */
export const armasDaFicha = (d: DadosCoc): Arma[] => [ARMA_DESARMADO, ...d.weapons]

/**
 * O ataque com uma arma: um d100 contra a perícia dela, com a dificuldade (alcance) e os dados
 * extras (mirar, queima-roupa, penalidades) dos ajustes. A chave é o id da arma.
 */
export function testeDeAtaque(
  d: DadosCoc,
  a: Arma,
  ajustes: AjustesDoAtaque = SEM_AJUSTES,
): TesteDaFicha {
  const pericia = periciaDoAtaque(d, a)
  const t = trio(pericia.valor)
  const dificuldade = dificuldadeDoAtaque(a, ajustes)
  const extras = extrasDoAtaque(a, ajustes)
  return {
    ...d100('attack', a.id, `Ataque · ${a.name || 'Arma'}`, t),
    ...(dificuldade !== 'regular' ? { dificuldade } : {}),
    ...(extras ? { extrasDoTeste: extras } : {}),
    ...(!ehArmaDeFogo(a) && a.skill !== 'throw' ? { combate: 'luta' as const } : {}),
    detalhes: [
      `${pericia.nome}: ${t.valor}${pericia.naFicha || a.chance != null ? '' : ' (base, sem a perícia na ficha)'}`,
      `Normal: ${t.valor} · Difícil: ${t.metade} · Extremo: ${t.quinto}`,
    ],
  }
}

/** O dano da arma (normal ou extremo), ou null quando a arma não tem dano em fórmula. */
export function testeDeDano(
  d: DadosCoc,
  a: Arma,
  tipo: TipoDeDano = 'normal',
  faixa: Faixa = 0,
): TesteDaFicha | null {
  const formula = formulaDoDano(d, a, tipo, faixa)
  if (!formula) return null
  const nome = a.name || 'Arma'
  return {
    categoria: 'damage',
    key: `${a.id}:${tipo}`,
    label: tipo === 'extremo' ? `Dano extremo · ${nome}` : `Dano · ${nome}`,
    formula,
    usaD20: false,
    ...(tipo === 'extremo'
      ? { detalhes: [a.impale ? 'Empalou: o máximo mais uma rolagem' : 'O dano máximo'] }
      : {}),
  }
}

/**
 * Conjurar: rola os custos com dado (o servidor sorteia) e a ficha desconta tudo depois
 * (`depoisDeRolar`). Null quando nenhum custo tem dado (a ficha desconta direto) ou não dá para ler.
 */
export function testeDeConjurar(f: Feitico): TesteDaFicha | null {
  const custos = custosDoFeitico(f)
  const formula = custos ? formulaDosCustos(custos) : null
  if (!formula) return null
  return {
    categoria: 'spell',
    key: f.id,
    label: `Conjurar · ${f.name || 'Feitiço'}`,
    formula,
    usaD20: false,
    enviaCheck: true,
    detalhes: ['Os custos com dado: PM, SAN e POD, nessa ordem'],
  }
}

export const testeDeSorte = (d: DadosCoc) => d100('luck', 'luck', 'Sorte', trio(d.luck.current))

/** O teste de Sanidade leva a INT: se a perda for de 5 ou mais, o servidor rola o teste de INT junto. */
export const testeDeSanidade = (d: DadosCoc): TesteDaFicha => ({
  ...d100('sanity', 'sanity', 'Teste de Sanidade', trio(sanidadeAtual(d))),
  alvoDeInt: d.characteristics.int,
})

/** Perícias que nunca ganham a marca de melhoria (o livro nem dá a caixinha a elas). */
const SEM_MARCA = new Set(['cthulhuMythos', 'creditRating'])

/**
 * A marca de melhoria automática: um sucesso numa perícia marca a caixinha dela. Não marca com
 * Sorte gasta, com dado de bônus, nas perícias sem caixinha nem no teste oposto (só o vencedor
 * marcaria, e isso o jogador marca à mão quando o card mostra quem venceu).
 */
export function depoisDeRolar(
  d: DadosCoc,
  r: Rolagem,
  { oposto }: { oposto: boolean },
): Remendo<DadosCoc> | null {
  const t = r.check
  if (t?.type === 'spell') return depoisDeConjurar(d, t.key, r)
  if (comNivel(t) && t.type === 'attack') return depoisDoAtaque(d, r, oposto)
  // Teste de Sanidade com a perda (rolada pelo servidor): desconta e marca as insanidades.
  if (comNivel(t) && t.type === 'sanity' && t.sanityLoss)
    return perderSanidade(d, t.sanityLoss.amount, {
      entendeu: !!t.sanityLoss.intCheck && sucesso(t.sanityLoss.intCheck.level),
    })
  if (!comNivel(t) || t.type !== 'skill' || !sucesso(t.level) || t.luckSpent) return null
  if (SEM_MARCA.has(t.key) || r.results.some((termo) => termo.bonusDice)) return null
  if (oposto) return null
  if (d.skills[t.key as Pericia]) {
    if (d.skills[t.key as Pericia]?.improve) return null
    return {
      skills: { [t.key]: { ...d.skills[t.key as Pericia], improve: true } },
    } as Remendo<DadosCoc>
  }
  if (PERICIAS.some((p) => p.key === t.key))
    return { skills: { [t.key]: { value: null, improve: true } } } as Remendo<DadosCoc>
  const outra = d.otherSkills.find((o) => o.id === t.key)
  if (!outra || outra.improve) return null
  return {
    otherSkills: d.otherSkills.map((o) => (o.id === t.key ? { ...o, improve: true } : o)),
  } as Remendo<DadosCoc>
}

/** Os valores rolados dos custos (um por termo com dado, na ordem da fórmula). */
const valoresDosDados = (r: Rolagem) =>
  r.results.flatMap((termo) => (termo.sides ? [termo.subtotal ?? 0] : []))

/** Conjurou (pela ficha, pela bandeja ou pelo pedido): paga os custos com os dados rolados. */
function depoisDeConjurar(d: DadosCoc, id: string, r: Rolagem): Remendo<DadosCoc> | null {
  const f = d.spells.find((s) => s.id === id)
  if (!f) return null
  return (
    pagarConjuracao(d, f, valoresDosDados(r), (dd, p) => perderSanidade(dd, p))?.remendo ?? null
  )
}

/**
 * Atacou com uma arma: gasta 1 de munição; resultado igual ou maior que o defeito emperra (só
 * arma de fogo); e o sucesso marca a melhoria da perícia, com as regras de sempre.
 */
function depoisDoAtaque(d: DadosCoc, r: Rolagem, oposto: boolean): Remendo<DadosCoc> | null {
  const t = r.check
  if (!comNivel(t)) return null
  const arma = d.weapons.find((w) => w.id === t.key)
  let remendo: Remendo<DadosCoc> | null = null
  if (arma && (usaMunicao(arma) || (ehArmaDeFogo(arma) && arma.malfunction != null))) {
    const emperrou =
      ehArmaDeFogo(arma) && arma.malfunction != null && (r.total ?? 0) >= arma.malfunction
    remendo = {
      weapons: d.weapons.map((w) =>
        w.id === arma.id
          ? {
              ...w,
              ...(usaMunicao(w) ? { loaded: Math.max(0, municaoAtual(w) - 1) } : {}),
              ...(emperrou ? { jammed: true } : {}),
            }
          : w,
      ),
    }
  }
  // A melhoria vai na perícia da arma (as mesmas regras do teste de perícia).
  const pericia = periciaDaArma(d, (arma ?? ARMA_DESARMADO).skill)
  if (!pericia.naFicha) return remendo
  const comoPericia = depoisDeRolar(
    d,
    { ...r, check: { ...t, type: 'skill', key: pericia.chave } },
    { oposto },
  )
  return comoPericia ? { ...remendo, ...comoPericia } : remendo
}

/** Tudo o que a ficha rola, para a bandeja ("Da ficha") e o pedido de teste do mestre. */
export function testes(d: DadosCoc): TesteDaFicha[] {
  return [
    ...CARACTERISTICAS.map((c) => testeDeCaracteristica(d, c)),
    testeDeSorte(d),
    testeDeSanidade(d),
    // As da era moderna só com valor: a bandeja não sabe a época da campanha.
    ...PERICIAS.filter((p) => p.epoca === 'any' || d.skills[p.key]?.value != null).map((p) =>
      testeDePericia(d, p.key),
    ),
    ...d.otherSkills.flatMap((o) => testeDeOutraPericia(d, o.id) ?? []),
    ...armasDaFicha(d).flatMap((a) => {
      const dano = testeDeDano(d, a)
      return dano ? [testeDeAtaque(d, a), dano] : [testeDeAtaque(d, a)]
    }),
    ...d.spells.flatMap((f) => testeDeConjurar(f) ?? []),
  ]
}
