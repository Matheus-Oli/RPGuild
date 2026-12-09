import type { Epoca } from '@/lib/api/campanhas'
import type { Remendo } from '../../remendo'
import {
  PERICIAS,
  type BaseDaPericia,
  type DadosCoc,
  type DefinicaoDePericia,
  type OutraPericia,
  type Pericia,
} from './dados'

/**
 * O motor do Call of Cthulhu (7ª edição): as contas da ficha, todas funções puras. As regras vêm do
 * livro básico (capítulo 3); o que é decisão do RPGuild está em docs/call-of-cthulhu/.
 */

export const metade = (v: number) => Math.floor(v / 2)
export const quinto = (v: number) => Math.floor(v / 5)

/** Valor, metade (Difícil) e um quinto (Extremo): o trio que aparece em toda a ficha. */
export interface Trio {
  valor: number
  metade: number
  quinto: number
}
export const trio = (valor: number): Trio => ({
  valor,
  metade: metade(valor),
  quinto: quinto(valor),
})

/** A época da campanha, com a padrão (anos 1920) quando o mestre não escolheu. */
export const epocaDa = (era: Epoca | null | undefined): Epoca => era ?? '1920s'

// ---- Atributos derivados ----

/** PV máximo: (CON + TAM) / 10, para baixo. */
export const pvMaximo = (d: DadosCoc) =>
  Math.floor((d.characteristics.con + d.characteristics.siz) / 10)

/** PM máximo: um quinto do POD. */
export const pmMaximo = (d: DadosCoc) => quinto(d.characteristics.pow)

/** Sanidade máxima: 99 menos o Mythos de Cthulhu. */
export const sanidadeMaxima = (d: DadosCoc) => Math.max(0, 99 - valorDaPericia(d, 'cthulhuMythos'))

/** Sanidade inicial: a anotada na criação, ou o POD. */
export const sanidadeInicial = (d: DadosCoc) => d.sanity.starting ?? d.characteristics.pow

export const pvAtual = (d: DadosCoc) => d.hp.current ?? pvMaximo(d)
export const pmAtual = (d: DadosCoc) => d.magic.current ?? pmMaximo(d)
export const sanidadeAtual = (d: DadosCoc) =>
  Math.min(d.sanity.current ?? sanidadeInicial(d), sanidadeMaxima(d))

/**
 * Lesão grave: um dano de uma vez igual ou maior que metade do PV máximo (para cima: com 15 PV, 8 ou
 * mais, como no exemplo do livro, p. 120).
 */
export const limiteDoFerimentoGrave = (d: DadosCoc) => Math.max(1, Math.ceil(pvMaximo(d) / 2))

/** Dano Extra e Corpo pela soma de FOR e TAM (Tabela 1 do livro). */
export function danoExtraECorpo(d: DadosCoc): { danoExtra: string; corpo: number } {
  const soma = d.characteristics.str + d.characteristics.siz
  if (soma <= 64) return { danoExtra: '-2', corpo: -2 }
  if (soma <= 84) return { danoExtra: '-1', corpo: -1 }
  if (soma <= 124) return { danoExtra: '0', corpo: 0 }
  if (soma <= 164) return { danoExtra: '+1d4', corpo: 1 }
  if (soma <= 204) return { danoExtra: '+1d6', corpo: 2 }
  // De 205 em diante: +2D6 e Corpo 3, e mais 1D6 e 1 de Corpo a cada 80 pontos (ou fração).
  const faixas = Math.ceil((soma - 204) / 80)
  return { danoExtra: `+${1 + faixas}d6`, corpo: 2 + faixas }
}

/** MOV: 7, 8 ou 9 por FOR, DES e TAM, menos 1 a cada década a partir dos 40 anos. */
export function movimento(d: DadosCoc): { valor: number; base: number; pelaIdade: number } {
  const { str, dex, siz } = d.characteristics
  const base = str < siz && dex < siz ? 7 : str > siz && dex > siz ? 9 : 8
  const idade = d.identity.age ?? 0
  const pelaIdade = idade >= 40 ? Math.min(5, Math.floor(idade / 10) - 3) : 0
  return { valor: Math.max(0, base - pelaIdade), base, pelaIdade }
}

// ---- Perícias ----

const DEFINICOES = new Map<string, DefinicaoDePericia>(PERICIAS.map((p) => [p.key, p]))

export const definicaoDaPericia = (p: Pericia) => DEFINICOES.get(p)!

export function baseDaPericia(d: DadosCoc, base: BaseDaPericia): number {
  if (base === 'halfDex') return metade(d.characteristics.dex)
  if (base === 'edu') return d.characteristics.edu
  return base
}

/** O valor de uma perícia da ficha padrão: o escrito, ou a base. */
export function valorDaPericia(d: DadosCoc, p: Pericia): number {
  return d.skills[p]?.value ?? baseDaPericia(d, definicaoDaPericia(p).base)
}

export const valorDaOutraPericia = (o: OutraPericia) => o.value ?? o.base

/**
 * Aparece na ficha: as perícias das duas épocas sempre; as da era moderna só na moderna, ou quando já
 * têm valor (a campanha mudou de época e a ficha não perde nada).
 */
export function periciaNaEpoca(d: DadosCoc, p: Pericia, epoca: Epoca): boolean {
  const def = definicaoDaPericia(p)
  return def.epoca === 'any' || epoca === 'modern' || d.skills[p]?.value != null
}

// ---- Finanças (Tabela II: Dinheiro e Patrimônio) ----

export interface Financas {
  faixa: string
  dinheiro: string
  patrimonio: string
  gastos: string
}

function dolar(v: number) {
  if (v >= 1_000_000) {
    const milhoes = v / 1_000_000
    const texto = milhoes.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
    return `$${texto} ${milhoes < 2 ? 'milhão' : 'milhões'}`
  }
  const casas = v % 1 ? 2 : 0
  return `$${v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: 2 })}`
}

/** O que o Nível de Crédito dá na época: dinheiro em mãos, patrimônio e nível de gastos. */
export function financas(nc: number, epoca: Epoca): Financas {
  const anos20 = epoca === '1920s'
  if (nc <= 0)
    return {
      faixa: 'Pobretão',
      dinheiro: dolar(anos20 ? 0.5 : 10),
      patrimonio: 'Nenhum',
      gastos: dolar(anos20 ? 0.5 : 10),
    }
  if (nc <= 9)
    return {
      faixa: 'Pobre',
      dinheiro: dolar(nc * (anos20 ? 1 : 20)),
      patrimonio: dolar(nc * (anos20 ? 10 : 200)),
      gastos: dolar(anos20 ? 2 : 40),
    }
  if (nc <= 49)
    return {
      faixa: 'Médio',
      dinheiro: dolar(nc * (anos20 ? 2 : 40)),
      patrimonio: dolar(nc * (anos20 ? 50 : 1000)),
      gastos: dolar(anos20 ? 10 : 200),
    }
  if (nc <= 89)
    return {
      faixa: 'Abastado',
      dinheiro: dolar(nc * (anos20 ? 5 : 100)),
      patrimonio: dolar(nc * (anos20 ? 500 : 10_000)),
      gastos: dolar(anos20 ? 50 : 1000),
    }
  if (nc <= 98)
    return {
      faixa: 'Rico',
      dinheiro: dolar(nc * (anos20 ? 20 : 400)),
      patrimonio: dolar(nc * (anos20 ? 2000 : 40_000)),
      gastos: dolar(anos20 ? 250 : 5000),
    }
  return {
    faixa: 'Ricaço',
    dinheiro: dolar(anos20 ? 50_000 : 1_000_000),
    patrimonio: anos20 ? '$5 milhões ou mais' : '$100 milhões ou mais',
    gastos: dolar(anos20 ? 5000 : 100_000),
  }
}

/** Cor do número e da barra (PV, Sanidade): cheia, ferida, quase no fim, zerada. */
export const corDaBarra = (atual: number, maximo: number) =>
  atual <= 0
    ? 'var(--vinho)'
    : maximo > 0 && atual / maximo <= 0.25
      ? 'var(--terracota)'
      : maximo > 0 && atual / maximo <= 0.5
        ? 'rgb(var(--ouro-rgb))'
        : 'var(--azul)'

// ---- Sanidade (capítulo 8) ----

/** Perder isto ou mais de uma vez pede o teste de INT (passar nele causa a insanidade temporária). */
export const PERDA_QUE_PEDE_INT = 5

/** A Sanidade no começo do dia de jogo (ainda não marcada: a de agora). */
export const sanidadeNoComecoDoDia = (d: DadosCoc) => d.sanity.dayStart ?? sanidadeAtual(d)

/** Perder isto ou mais no mesmo dia causa a insanidade indefinida: um quinto da do começo do dia. */
export const limiteDaPerdaDoDia = (d: DadosCoc) => Math.max(1, quinto(sanidadeNoComecoDoDia(d)))

/**
 * Perde Sanidade: desconta (até 0), soma na perda do dia (marcando o começo do dia na primeira) e
 * liga as insanidades que a perda causa. `entendeu`: o teste de INT de quem perdeu 5 ou mais passou.
 * As insanidades só ligam aqui; quem desliga é o jogador ou o mestre.
 */
export function perderSanidade(
  d: DadosCoc,
  pontos: number,
  { entendeu = false }: { entendeu?: boolean } = {},
): Remendo<DadosCoc> {
  const atual = sanidadeAtual(d)
  const novo = Math.max(0, atual - Math.max(0, pontos))
  const comecoDoDia = sanidadeNoComecoDoDia(d)
  const perdaDoDia = d.sanity.lossToday + Math.max(0, pontos)
  return {
    sanity: { current: novo, dayStart: comecoDoDia, lossToday: perdaDoDia },
    status: {
      ...(entendeu && pontos >= PERDA_QUE_PEDE_INT ? { temporaryInsanity: true } : {}),
      ...(pontos > 0 && perdaDoDia >= Math.max(1, quinto(comecoDoDia))
        ? { indefiniteInsanity: true }
        : {}),
      ...(novo === 0 ? { permanentInsanity: true } : {}),
    },
  }
}

/** "Novo dia": zera a perda do dia; o começo do próximo é marcado na primeira perda. */
export const novoDia = (): Remendo<DadosCoc> => ({ sanity: { dayStart: null, lossToday: 0 } })

/**
 * Muda o Mythos de Cthulhu: a Sanidade máxima (99 − Mythos) cai na hora, e a atual acompanha se
 * passar dela.
 */
export function mudarMythos(d: DadosCoc, valor: number): Remendo<DadosCoc> {
  const maxima = Math.max(0, 99 - valor)
  const atual = d.sanity.current ?? sanidadeInicial(d)
  return {
    skills: { cthulhuMythos: { ...(d.skills.cthulhuMythos ?? { improve: false }), value: valor } },
    ...(atual > maxima ? { sanity: { current: maxima } } : {}),
  }
}

// ---- Ferimentos e cura (capítulo 6, p. 119–122) ----

export interface DanoSofrido {
  remendo: Remendo<DadosCoc>
  /** Dano de uma vez ≥ metade do PV máximo. */
  grave: boolean
  /** Dano de uma vez maior que o PV máximo. */
  morreu: boolean
  /** Ficou morrendo (lesão grave e PV 0). */
  morrendo: boolean
}

/**
 * Sofre dano de uma vez: o PV não fica negativo; dano maior que o máximo mata; metade ou mais é lesão
 * grave; PV 0 com lesão grave é morrendo (e inconsciente), sem lesão grave é só inconsciente.
 */
export function sofrerDano(d: DadosCoc, dano: number): DanoSofrido {
  const pontos = Math.max(0, dano)
  if (pontos > pvMaximo(d))
    return {
      remendo: {
        hp: { current: 0 },
        status: {
          dead: true,
          majorWound: true,
          unconscious: true,
          dying: false,
          stabilized: false,
        },
      },
      grave: true,
      morreu: true,
      morrendo: false,
    }
  const grave = pontos > 0 && pontos >= limiteDoFerimentoGrave(d)
  const novo = Math.max(0, pvAtual(d) - pontos)
  const majorWound = d.status.majorWound || grave
  const morrendo = novo === 0 && majorWound
  return {
    remendo: {
      hp: { current: novo },
      status: {
        majorWound,
        ...(novo === 0 ? { unconscious: true } : {}),
        ...(morrendo ? { dying: true, stabilized: false } : {}),
      },
    },
    grave,
    morreu: false,
    morrendo,
  }
}

/** Volta PV (até o máximo). Com PV acima de 0, deixa de morrer; com metade do máximo, a lesão grave sara. */
export function curar(d: DadosCoc, pontos: number): Remendo<DadosCoc> {
  const max = pvMaximo(d)
  const novo = Math.min(max, pvAtual(d) + Math.max(0, pontos))
  return {
    hp: { current: novo },
    status: {
      ...(novo > 0 && !d.status.stabilized ? { dying: false } : {}),
      ...(d.status.majorWound && novo >= Math.ceil(max / 2) ? { majorWound: false } : {}),
    },
  }
}

/**
 * Primeiros Socorros que deram certo: em quem está morrendo, estabiliza (1 PV temporário, teste de
 * CON a cada hora até a Medicina); nos outros, recupera 1 PV.
 */
export function primeirosSocorros(d: DadosCoc): Remendo<DadosCoc> {
  if (d.status.dying && !d.status.stabilized)
    return { hp: { current: 1 }, status: { stabilized: true } }
  return curar(d, 1)
}

/**
 * Medicina que deu certo, com os `pontos` rolados (1D3): em quem está morrendo (já estabilizado),
 * tira o "morrendo"; nos outros, só recupera.
 */
export function medicina(d: DadosCoc, pontos: number): Remendo<DadosCoc> {
  const cura = curar(d, pontos)
  if (!d.status.dying) return cura
  return { ...cura, status: { ...cura.status, dying: false, stabilized: false } }
}

/** O teste de CON de quem está morrendo falhou: sem estar estabilizado, morre; estabilizado, piora. */
export function falhouMorrendo(d: DadosCoc): Remendo<DadosCoc> {
  if (d.status.stabilized) return { hp: { current: 0 }, status: { stabilized: false } }
  return { status: { dead: true, dying: false } }
}

/** Um dia de descanso: sem lesão grave, recupera 1 PV; com ela, nada (o teste é semanal). */
export const diaDeRecuperacao = (d: DadosCoc): Remendo<DadosCoc> =>
  d.status.majorWound ? {} : curar(d, 1)

/**
 * O fim de uma semana com lesão grave, pelo teste de CON: fracasso, nada; sucesso, os `pontos`
 * rolados (1D3); sucesso Extremo (ou crítico), os pontos (2D3) e a lesão grave sara.
 */
export function semanaDeRecuperacao(
  d: DadosCoc,
  extremo: boolean,
  pontos: number,
): Remendo<DadosCoc> {
  const cura = curar(d, pontos)
  return extremo ? { ...cura, status: { ...cura.status, majorWound: false } } : cura
}
