import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Rolagem } from '@/lib/api/rolagens'
import { comSituacional, ehCheckFu } from '@/features/rolagens/checkFu'
import type { Invocacoes } from '@/features/rolagens/AcoesDoFu'
import type { Remendo } from '../../remendo'
import type { TesteDaFicha } from '../tipos'
import { ATRIBUTOS, type Atributo, type DadosFu } from './dados'
import { arcanoInvocado } from './arcanos'
import { ehFeiticoDaFera, numerosDoFeitico, type FeiticoDaFicha } from './feiticos'
import {
  armaMagica,
  armasNasMaos,
  bonusDoAtaque,
  bonusDoFeitico,
  bonusDosChecks,
  slTotal,
  tipoDeDanoDaHoplosfera,
  tipoDeDanoTrocado,
  type ArmaNaMao,
  type Parcela,
} from './motor'
import { gastarUltima, ultimaAtual, vilaoAtivo, calculoDaFicha } from './npc/ficha'
import {
  calcularNpc,
  perfilDoFamiliar,
  type AtaqueDeNpc,
  type DadosDoNpc,
  type FeiticoDeNpc,
} from './npc/modelo'
import { dadoAtual, emCrisis, forcaDoBond } from './regras'
import { tipoDaTerioforma } from './techno/terioformas'
import { ehItemVirtual } from './techno/veiculo'
import { NOME_DO_ATRIBUTO } from './textos'

export type Par = readonly [Atributo, Atributo]

/** "DEX + INS", na ordem em que os dados são rolados. */
export const nomeDoPar = ([a, b]: Par) =>
  `${NOME_DO_ATRIBUTO[a].sigla} + ${NOME_DO_ATRIBUTO[b].sigla}`

/**
 * O Check de dois atributos (podem ser o mesmo), com os dados de agora: os status já contam. A chave
 * não depende da ordem ("ins+dex" vira "dex+ins"), para casar com o pedido do mestre. O que soma em
 * todo Check (Adversity, com algum status) já vai no modificador da fórmula.
 */
export function checkDoPar(d: DadosFu, par: Par, label = nomeDoPar(par), extra = 0): TesteDaFicha {
  const ordenado = [...par].sort((x, y) => ATRIBUTOS.indexOf(x) - ATRIBUTOS.indexOf(y))
  return {
    categoria: 'fu_check',
    key: ordenado.join('+'),
    label,
    formula: comSituacional(
      par.map((a) => `1d${dadoAtual(d, a)}`).join('+'),
      bonusDosChecks(d) + extra,
    ),
    usaD20: false,
    atributos: [...par],
  }
}

const somar = (p: Parcela[]) => p.reduce((s, x) => s + x.valor, 0)

/**
 * Os dois atributos do Accuracy Check da arma. Com Steady Hand (Pilot), o módulo de arma do veículo
 * troca um atributo por MIG: aqui, o de dado menor, se o dado de MIG for maior.
 */
export function parDoAtaque(d: DadosFu, a: ArmaNaMao): readonly [Atributo, Atributo] {
  const par = a.numeros.precisao
  if (!a.item || !ehItemVirtual(a.item.id) || slTotal(d, 'steady-hand') === 0) return par
  const [x, y] = par
  const menor = dadoAtual(d, x) <= dadoAtual(d, y) ? 0 : 1
  if (dadoAtual(d, 'mig') <= dadoAtual(d, par[menor])) return par
  return menor === 0 ? ['mig', y] : [x, 'mig']
}

/** Os números de um ataque: o Accuracy Check (com as parcelas) e o "n" do dano (HR + n). */
export function numerosDoAtaque(d: DadosFu, a: ArmaNaMao) {
  const extra = bonusDoAtaque(d, {
    distancia: a.numeros.distancia,
    crisis: emCrisis(d),
    desarmado: !a.item,
    item: a.item?.id ?? null,
  })
  const precisao: Parcela[] = [
    ...(a.numeros.bonusDePrecisao ? [{ valor: a.numeros.bonusDePrecisao, origem: a.nome }] : []),
    ...extra.accuracy,
  ]
  const dano: Parcela[] = [
    ...(a.numeros.dano ? [{ valor: a.numeros.dano, origem: a.nome }] : []),
    ...extra.dano,
  ]
  return {
    precisao,
    dano,
    bonusDePrecisao: somar(precisao),
    n: somar(dano),
    /** O tipo de dano: o da terioforma, o da hoplosfera, o do acessório com Damage Change ou o da arma. */
    tipoDeDano:
      tipoDaTerioforma(d.mutant.active)?.tipo ??
      tipoDeDanoDaHoplosfera(d, a.item?.id) ??
      tipoDeDanoTrocado(d) ??
      a.numeros.tipoDeDano,
    /** Quality Magical: mira a Magic Defense. */
    magica: armaMagica(a.item),
  }
}

/**
 * O ataque com a arma (livro, p. 68): o Accuracy Check com os atributos da arma (dados atuais) e o
 * bônus dela, das Skills e das Qualities; contra a Defense digitada (`dl`) ou a de um alvo do
 * conflito (a Magic Defense, com a Quality Magical). O dano
 * (HR + n, com o tipo) vai junto, e o servidor grava o total.
 */
export function ataqueDaArma(
  d: DadosFu,
  a: ArmaNaMao,
  {
    dl,
    alvo,
    duasArmas,
    extra = 0,
    precisao = 0,
    tipo,
  }: {
    dl?: number
    alvo?: string
    duasArmas?: boolean
    extra?: number
    /** Bônus a mais no Accuracy Check (Alta Velocidade: +NP no ataque livre). */
    precisao?: number
    /** O tipo que o dano vira (Shadow Strike: dark; infusões). */
    tipo?: TipoDeDano
  } = {},
): TesteDaFicha {
  const par = parDoAtaque(d, a)
  const ordenado = [...par].sort((x, y) => ATRIBUTOS.indexOf(x) - ATRIBUTOS.indexOf(y))
  const numeros = numerosDoAtaque(d, a)
  const { bonusDePrecisao, magica } = numeros
  const tipoDeDano = tipo ?? numeros.tipoDeDano
  const n = numeros.n + extra
  // Arcano da Espada fundido (p. 181): o dano dos ataques perde o tipo.
  const semTipo = arcanoInvocado(d)?.catalogo?.id === 'sword'
  return {
    categoria: 'fu_check',
    key: ordenado.join('+'),
    label: `Precisão · ${a.nome}`,
    formula: comSituacional(
      par.map((x) => `1d${dadoAtual(d, x)}`).join('+'),
      bonusDePrecisao + precisao,
    ),
    usaD20: false,
    atributos: [...par],
    ...(alvo ? { alvoDoConflito: alvo } : dl != null ? { dl } : {}),
    arma: {
      name: a.nome.trim() || 'Arma',
      damage: n,
      damageType: tipoDeDano,
      ...(magica ? { magic: true } : {}),
      ...(duasArmas ? { noHighRoll: true } : {}),
      ...(semTipo ? { untyped: true } : {}),
    },
  }
}

/** O bônus de dano do segundo ataque do turno com Ambidextrous (p. 237): duas armas de categorias diferentes. */
export const DANO_DO_SEGUNDO_ATAQUE = 5

/** Há uma arma Arcane equipada (Magic Artillery). */
export const armaArcaneNasMaos = (d: DadosFu) =>
  armasNasMaos(d).some((a) => a.numeros.categoria === 'arcane')

/** Os números do Magic Check de um feitiço ofensivo: o bônus (com as parcelas) e o "n" do dano. */
export function numerosDoFeiticoOfensivo(d: DadosFu, s: FeiticoDaFicha) {
  const f = numerosDoFeitico(s)
  const extra = bonusDoFeitico(d, { armaArcane: armaArcaneNasMaos(d), crisis: emCrisis(d) })
  const dano: Parcela[] = f.dano ? [{ valor: f.dano.n, origem: f.nome }, ...extra.dano] : []
  return {
    precisao: extra.accuracy,
    dano,
    bonus: somar(extra.accuracy),
    n: f.dano ? somar(dano) : null,
    // Eletrófora, Pirófora, Pneumófora e Toxicófora: todo o dano dos feitiços vira o tipo delas.
    tipoDeDano: f.dano ? (tipoDaTerioforma(d.mutant.active)?.tipo ?? f.dano.tipo) : null,
  }
}

/** O Magic Check dos feitiços (p. 115): INS + WLP, com os dados atuais. */
export const PAR_DA_MAGIA: Par = ['ins', 'wlp']

/**
 * O Magic Check de um feitiço ofensivo (p. 116): INS + WLP e os bônus, contra a Magic Defense digitada
 * (`dl`) ou a dos alvos do conflito (um Check só para todos). O dano (HR + n, com o tipo) vai junto, e
 * o servidor grava o total.
 */
export function magicCheck(
  d: DadosFu,
  s: FeiticoDaFicha,
  {
    dl,
    alvos,
    cataclismo = 0,
    lamina,
    extra = 0,
    tipo,
  }: {
    dl?: number
    alvos?: string[]
    /** Cataclysm (p. 186): os MP somados ao custo; cada 10 dá +5 de dano. */
    cataclismo?: number
    /** Spellblade (p. 186): a arma (não Arcane) pela qual o feitiço sai. */
    lamina?: ArmaNaMao
    /** Dano a mais (dons de dano do Esper, Arpátida). */
    extra?: number
    /** O tipo que o dano vira (dons de dano do Esper). */
    tipo?: TipoDeDano
  } = {},
): TesteDaFicha {
  const f = numerosDoFeitico(s)
  const numeros = numerosDoFeiticoOfensivo(d, s)
  const tipoDeDano = numeros.tipoDeDano && (tipo ?? numeros.tipoDeDano)
  const n = numeros.n == null ? null : numeros.n + Math.floor(cataclismo / 10) * 5 + extra
  // Spellblade: a fórmula do Accuracy da arma (atributos e bônus dela) e +SL se tiver DEX.
  // Talking Beast: o feitiço de NPC rola MIG + WLP (Atlas Natural Fantasy, p. 124).
  const par: Par = lamina
    ? parDoAtaque(d, lamina)
    : ehFeiticoDaFera(s)
      ? ['mig', 'wlp']
      : PAR_DA_MAGIA
  const bonus =
    numeros.bonus +
    (lamina
      ? lamina.numeros.bonusDePrecisao + (par.includes('dex') ? slTotal(d, 'spellblade') : 0)
      : 0)
  const ordenado = [...par].sort((x, y) => ATRIBUTOS.indexOf(x) - ATRIBUTOS.indexOf(y))
  return {
    categoria: 'fu_check',
    key: ordenado.join('+'),
    label: `Teste de Magia · ${f.nome}${lamina ? ` (por ${lamina.nome})` : ''}`,
    formula: comSituacional(par.map((x) => `1d${dadoAtual(d, x)}`).join('+'), bonus),
    usaD20: false,
    atributos: [...par],
    ...(alvos?.length ? { alvosDoFeitico: alvos } : dl != null ? { dl } : {}),
    feitico: {
      name: f.nome.trim() || 'Feitiço',
      ...(n != null && tipoDeDano ? { damage: n, damageType: tipoDeDano } : {}),
    },
  }
}

/** O Magic Check do Ritual (p. 119): o par da disciplina, contra a Difficulty da potência. */
export function checkDoRitual(d: DadosFu, par: Par, dl: number, label: string): TesteDaFicha {
  return { ...checkDoPar(d, par, label), dl }
}

/**
 * Focused (Loremaster): +NP nos testes abertos (sem Difficulty Level nem oposição) de AST + AST.
 * O Estudo é um deles.
 */
export const bonusDoFoco = (d: DadosFu, par: Par, aberto: boolean) =>
  aberto && par[0] === 'ins' && par[1] === 'ins' ? slTotal(d, 'focused') : 0

/** Guard (livro, p. 70): +2 nos testes opostos até o início do próximo turno. */
export const BONUS_DO_GUARD_NO_OPOSTO = 2

/** O bônus de um teste oposto agora (o Guard ligado dá +2). */
export const bonusNoOposto = (d: DadosFu) => (d.conflict.guard ? BONUS_DO_GUARD_NO_OPOSTO : 0)

/** Os dez pares possíveis de atributos, na ordem do livro. */
const PARES: Par[] = ATRIBUTOS.flatMap((a, i) => ATRIBUTOS.slice(i).map((b): Par => [a, b]))

export const testes = (d: DadosFu): TesteDaFicha[] => PARES.map((par) => checkDoPar(d, par))

/** Situações comuns e os atributos sugeridos (livro, p. 51, com palavras nossas). */
export const CHECKS_FREQUENTES: { nome: string; par: Par }[] = [
  { nome: 'Agir sem ser notado', par: ['dex', 'dex'] },
  { nome: 'Escapar de armadilha ou desabamento', par: ['dex', 'ins'] },
  { nome: 'Pegar alguém de surpresa', par: ['dex', 'ins'] },
  { nome: 'Fabricar ou consertar', par: ['dex', 'ins'] },
  { nome: 'Mover-se com graça', par: ['dex', 'wlp'] },
  { nome: 'Investigar ou lembrar', par: ['ins', 'ins'] },
  { nome: 'Sondar ou convencer alguém', par: ['ins', 'wlp'] },
  { nome: 'Erguer ou empurrar peso', par: ['mig', 'mig'] },
  { nome: 'Aguentar dor ou intimidar', par: ['mig', 'wlp'] },
]

const MAXIMO_DE_PONTOS = 999

// ---------------------------------------------------------------- NPC (passo 18)

/** O ataque básico de um NPC simplificado: o Accuracy Check (nível ÷ 10 + o bônus do ataque) e o dano (RA + n). */
export function ataqueDoNpc(
  d: DadosFu,
  a: DadosFu['npc']['attacks'][number],
  { dl, alvo }: { dl?: number; alvo?: string } = {},
): TesteDaFicha {
  const c = calculoDaFicha(d)
  const par = a.attributes
  const ordenado = [...par].sort((x, y) => ATRIBUTOS.indexOf(x) - ATRIBUTOS.indexOf(y))
  return {
    categoria: 'fu_check',
    key: ordenado.join('+'),
    label: `Precisão · ${a.name.trim() || 'Ataque'}`,
    formula: comSituacional(
      par.map((x) => `1d${dadoAtual(d, x)}`).join('+'),
      c.bonusDePrecisao + a.accuracy + bonusDosChecks(d),
    ),
    usaD20: false,
    atributos: [...par],
    ...(alvo ? { alvoDoConflito: alvo } : dl != null ? { dl } : {}),
    arma: {
      name: a.name.trim() || 'Ataque',
      damage: a.damage + c.bonusDeDano,
      damageType: a.type as never,
    },
  }
}

/** O Magic Check de um feitiço de NPC (p. 116 e 303); o "n" do dano já leva o bônus do nível. */
export function feiticoDoNpc(
  d: DadosFu,
  s: DadosFu['npc']['spells'][number],
  { dl, alvos }: { dl?: number; alvos?: string[] } = {},
): TesteDaFicha {
  const c = calculoDaFicha(d)
  const par = s.attributes
  const ordenado = [...par].sort((x, y) => ATRIBUTOS.indexOf(x) - ATRIBUTOS.indexOf(y))
  return {
    categoria: 'fu_check',
    key: ordenado.join('+'),
    label: `Teste de Magia · ${s.name.trim() || 'Feitiço'}`,
    formula: comSituacional(
      par.map((x) => `1d${dadoAtual(d, x)}`).join('+'),
      c.bonusDePrecisao + (s.accuracy ?? 0) + bonusDosChecks(d),
    ),
    usaD20: false,
    atributos: [...par],
    ...(alvos?.length ? { alvosDoFeitico: alvos } : dl != null ? { dl } : {}),
    feitico: {
      name: s.name.trim() || 'Feitiço',
      ...(s.damage != null
        ? { damage: s.damage + c.bonusDeDano, damageType: s.type as never }
        : {}),
    },
  }
}

/**
 * Os Checks do familiar do Diabolist (Atlas Techno Fantasy, p. 122), rolados pela ficha do dono: os
 * dados do familiar (sem status), o bônus do nível dele e o +3 nos Accuracy e Magic Checks.
 */
function checkDoFamiliar(
  f: DadosDoNpc,
  nivelDoDono: number,
  par: readonly [Atributo, Atributo],
  extra: number,
  rotulo: string,
  dl?: number,
): TesteDaFicha {
  const c = calcularNpc(f, perfilDoFamiliar(nivelDoDono))
  const ordenado = [...par].sort((x, y) => ATRIBUTOS.indexOf(x) - ATRIBUTOS.indexOf(y))
  return {
    categoria: 'fu_check',
    key: ordenado.join('+'),
    label: `${f.name.trim() || 'Familiar'} · ${rotulo}`,
    formula: comSituacional(
      par.map((x) => `1d${c.atributos[x]}`).join('+'),
      c.bonusDePrecisao + extra,
    ),
    usaD20: false,
    atributos: [...par],
    ...(dl != null ? { dl } : {}),
  }
}

export function ataqueDoFamiliar(
  f: DadosDoNpc,
  nivelDoDono: number,
  a: AtaqueDeNpc,
  dl?: number,
): TesteDaFicha {
  const c = calcularNpc(f, perfilDoFamiliar(nivelDoDono))
  const nome = a.name.trim() || 'Ataque'
  return {
    ...checkDoFamiliar(f, nivelDoDono, a.attributes, a.accuracy, `Precisão · ${nome}`, dl),
    arma: { name: nome, damage: a.damage + c.bonusDeDano, damageType: a.type as never },
  }
}

export function feiticoDoFamiliar(
  f: DadosDoNpc,
  nivelDoDono: number,
  s: FeiticoDeNpc,
  dl?: number,
): TesteDaFicha {
  const c = calcularNpc(f, perfilDoFamiliar(nivelDoDono))
  const nome = s.name.trim() || 'Feitiço'
  return {
    ...checkDoFamiliar(
      f,
      nivelDoDono,
      s.attributes,
      s.accuracy ?? 0,
      `Teste de Magia · ${nome}`,
      dl,
    ),
    feitico: {
      name: nome,
      ...(s.damage != null
        ? { damage: s.damage + c.bonusDeDano, damageType: s.type as never }
        : {}),
    },
  }
}

/**
 * Estudar a ficha de um NPC em cena (livro, p. 70 e 319): Check aberto de INS + INS, chave `study`. O
 * servidor grava a faixa do resultado (7+, 10+, 13+) e o que cada uma revela vem da rolagem.
 */
export function estudoDeNpc(
  d: DadosFu,
  npcId: string,
  nome: string,
  { licaoDolorosa = false }: { licaoDolorosa?: boolean } = {},
): TesteDaFicha {
  const foco = bonusDoFoco(d, ['ins', 'ins'], true)
  const licao = licaoDolorosa ? slTotal(d, 'painful-lessons') : 0
  const bonus = [foco ? `Foco +${foco}` : '', licao ? `Lição Dolorosa +${licao}` : '']
    .filter(Boolean)
    .join(', ')
  return {
    categoria: 'fu_check',
    key: 'study',
    label: `Estudar · ${nome}${bonus ? ` (${bonus})` : ''}`,
    formula: comSituacional(
      [dadoAtual(d, 'ins'), dadoAtual(d, 'ins')].map((n) => `1d${n}`).join('+'),
      bonusDosChecks(d) + foco + licao,
    ),
    usaD20: false,
    atributos: ['ins', 'ins'],
    estudoDoNpc: npcId,
  }
}

/** Um Fumble do personagem de jogador dá 1 Fabula Point (livro, p. 40). */
export function depoisDeRolar(
  d: DadosFu,
  r: Rolagem,
  { npc }: { npc: boolean },
): Remendo<DadosFu> | null {
  if (npc || !ehCheckFu(r.check) || !r.check.fumble) return null
  return { fabulaPoints: Math.min(MAXIMO_DE_PONTOS, d.fabulaPoints + 1) }
}

/** O que dá para invocar num Check (livro, p. 46 e 47). */
export const invocacoes = {
  ler: (d: DadosFu): Invocacoes =>
    // O Villain evoca os quatro Traços com Pontos de Ultima (p. 101); NPC não evoca Bond.
    d.kind === 'npc'
      ? {
          fabulaPoints: ultimaAtual(d),
          traits: {
            identity: d.npc.traits[0] ?? '',
            theme: d.npc.traits[1] ?? '',
            origin: d.npc.traits[2] ?? '',
            extra: d.npc.traits[3] ?? '',
          },
          bonds: [],
        }
      : {
          fabulaPoints: d.fabulaPoints,
          traits: { ...d.traits, extra: '' },
          bonds: d.bonds
            .map((b) => ({ id: b.id, nome: b.name.trim(), forca: forcaDoBond(b) }))
            .filter((b) => b.forca > 0),
        },
  gastar: (d: DadosFu): Remendo<DadosFu> =>
    d.kind === 'npc' ? gastarUltima(d, 1) : { fabulaPoints: Math.max(0, d.fabulaPoints - 1) },
  /** O NPC comum não evoca; o Villain com Pontos de Ultima, sim. */
  valem: (d: DadosFu, npc: boolean) => (npc ? d.kind === 'npc' && vilaoAtivo(d) : true),
}
