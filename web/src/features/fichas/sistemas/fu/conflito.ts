import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Remendo } from '../../remendo'
import { efeitoDoArcano } from './arcanos'
import { efeitoDaPeculiaridade } from './atlas/peculiaridades'
import { STATUS, type Afinidade, type DadosFu, type Status } from './dados'
import { TIPOS_DE_DANO } from './equipamento'
import { efeitoPassivoDoJardim } from './natural/jardim'
import {
  afinidadesDasHoplosferas,
  imuneAoStatus,
  qualitiesDosEquipados,
  slTotal,
  temHeroica,
} from './motor'
import { afinidadesDaEspecie } from './npc/especies'
import { NOME_DA_ESPECIE } from './npc/modelo'
import { valoresEscolhidos } from './qualidades'
import { resistenciaDoAntielemento } from './techno/veiculo'
import { atualDa, emCrisis, limiteDaCrisis, maximoDa, perder, recuperar } from './regras'

/**
 * O conflito na ficha (passo 9; livro básico, p. 58–99): afinidades e dano recebido (p. 68 e 92),
 * Guard (p. 70), zero HP com Surrender e Sacrifice (p. 88–89), descanso e Magic Tent (p. 90 e 104)
 * (as Opportunities, p. 41, ficam em `features/rolagens/checkFu.ts`). Funções
 * puras.
 */

/** Os nomes na tela (termos do livro, em inglês). */
export const NOME_DA_AFINIDADE: Record<Afinidade, string> = {
  vulnerable: 'Vulnerável',
  resistant: 'Resistente',
  immune: 'Imune',
  absorb: 'Absorção',
}

/** Uma afinidade e de onde ela vem. */
export interface FonteDeAfinidade {
  afinidade: Afinidade
  origem: string
}

const vazio = () =>
  Object.fromEntries(TIPOS_DE_DANO.map((t) => [t, [] as FonteDeAfinidade[]])) as Record<
    TipoDeDano,
    FonteDeAfinidade[]
  >

/**
 * De onde vem cada afinidade, por tipo de dano: as Qualities dos itens equipados (Resistance, Dual
 * Resistance, Bladebreaker, Immunity), o Arcano fundido, o Dark Blood em Crisis, o Guard (Resistant
 * a tudo) e o que está escrito na ficha.
 */
export function fontesDeAfinidade(d: DadosFu): Record<TipoDeDano, FonteDeAfinidade[]> {
  const r = vazio()
  const por = (t: string, afinidade: Afinidade, origem: string) =>
    r[t as TipoDeDano]?.push({ afinidade, origem })
  for (const x of qualitiesDosEquipados(d)) {
    if (x.q.id === 'resistance' || x.q.id === 'dual-resistance')
      for (const t of valoresEscolhidos(x.q, x.option)) por(t, 'resistant', x.origem)
    if (x.q.id === 'bladebreaker') por('physical', 'resistant', x.origem)
    if (x.q.id === 'immunity')
      for (const t of valoresEscolhidos(x.q, x.option)) por(t, 'immune', x.origem)
  }
  const arcano = efeitoDoArcano(d)
  for (const t of arcano.resistente ?? []) por(t, 'resistant', arcano.nome ?? 'Arcano')
  if (slTotal(d, 'dark-blood') > 0 && emCrisis(d)) {
    por('dark', 'resistant', 'Sangue das Trevas (crise)')
    por('poison', 'resistant', 'Sangue das Trevas (crise)')
  }
  const quirk = d.quirk && efeitoDaPeculiaridade(d.quirk.catalog, d.quirk.option)
  for (const [t, a] of Object.entries(quirk?.afinidades ?? {}))
    por(t, a as Afinidade, d.quirk?.name || 'Peculiaridade')
  const jardim = efeitoPassivoDoJardim(d)
  for (const t of jardim?.resistente ?? []) por(t, 'resistant', jardim?.origem ?? 'Jardim')
  // Hoplosferas elementais: Resistant com uma esfera no item, Immune com duas ou mais.
  for (const x of afinidadesDasHoplosferas(d)) por(x.tipo, x.afinidade, `Hoplosfera ${x.origem}`)
  // Veículo Pessoal: o módulo Antielemento ativo torna quem pilota Resistant ao tipo escolhido.
  const antielemento = resistenciaDoAntielemento(d)
  if (antielemento) por(antielemento.tipo, 'resistant', antielemento.origem)
  // Wall of Thorns (Atlas Natural Fantasy): Resistant a light e poison.
  if (temHeroica(d, 'wall-of-thorns'))
    for (const t of ['light', 'poison']) por(t, 'resistant', 'Muralha de Espinhos')
  // Inner Wellspring: Resistant ao tipo do manancial escolhido (water = ice).
  const interior = d.invoker.inner && TIPO_DO_MANANCIAL[d.invoker.inner]
  if (interior && temHeroica(d, 'inner-wellspring'))
    por(interior, 'resistant', 'Manancial Interior')
  // NPC simplificado: as regras da espécie (p. 304–305).
  if (d.kind === 'npc')
    for (const x of afinidadesDaEspecie(d.npc.species, d.npc.choices))
      por(x.tipo, x.afinidade, `espécie: ${NOME_DA_ESPECIE[d.npc.species]}`)
  if (d.conflict.guard) for (const t of TIPOS_DE_DANO) por(t, 'resistant', 'Guarda')
  // Efeitos que duram (passo E): Guarda-costas de um aliado deixa Resistente a todo dano.
  for (const e of d.temporaryEffects)
    if (e.kind === 'resistAll')
      for (const t of TIPOS_DE_DANO) por(t, 'resistant', `${e.label} de ${e.from}`)
  for (const t of TIPOS_DE_DANO) {
    const a = d.affinities[t]
    if (a) por(t, a, 'escrita na ficha')
  }
  return r
}

/**
 * A afinidade que vale (p. 92): Absorb vence todas; Immune vence Resistant e Vulnerable; Vulnerable
 * e Resistant juntos se anulam. `ignorarResistance` (Piercing e afins) tira as Resistances da conta.
 */
export function afinidadeFinal(
  fontes: FonteDeAfinidade[],
  ignorarResistance = false,
): Afinidade | null {
  const tem = (a: Afinidade) => fontes.some((f) => f.afinidade === a)
  if (tem('absorb')) return 'absorb'
  if (tem('immune')) return 'immune'
  const vul = tem('vulnerable')
  const res = tem('resistant') && !ignorarResistance
  if (vul && res) return null
  return vul ? 'vulnerable' : res ? 'resistant' : null
}

/** A afinidade de agora em cada tipo de dano. */
export const afinidadesDaFicha = (d: DadosFu) => {
  const f = fontesDeAfinidade(d)
  return Object.fromEntries(TIPOS_DE_DANO.map((t) => [t, afinidadeFinal(f[t])])) as Record<
    TipoDeDano,
    Afinidade | null
  >
}

/** Condenar, Trespassar (efeitos que duram): toda fonte causa +N de dano nesta ficha (soma os ativos). */
export const danoRecebidoAMais = (d: DadosFu) =>
  d.temporaryEffects.filter((t) => t.kind === 'damageTaken').reduce((n, t) => n + t.value, 0)

/** O dano recebido depois da afinidade: quanto HP perde (negativo = recupera) e a conta. */
export interface DanoRecebido {
  afinidade: Afinidade | null
  /** HP que perde; negativo = HP que recupera (Absorb). */
  perde: number
  conta: string
}

/**
 * O dano que chega (p. 68): Vulnerable perde o dobro, Resistant a metade (para baixo), Immune nada e
 * Absorb recupera o que perderia.
 */
function danoRecebidoSemEfeitos(
  d: DadosFu,
  valor: number,
  tipo: TipoDeDano,
  ignorarResistance = false,
  semTipo = false,
): DanoRecebido {
  const v = Math.max(0, Math.floor(valor))
  // Dano sem tipo (Arcano da Espada, p. 181): as Affinities não contam.
  if (semTipo) return { afinidade: null, perde: v, conta: `Sem tipo: perde ${v}` }
  const afinidade = afinidadeFinal(fontesDeAfinidade(d)[tipo], ignorarResistance)
  switch (afinidade) {
    case 'vulnerable':
      return { afinidade, perde: v * 2, conta: `Vulnerável: o dobro (${v} × 2)` }
    case 'resistant':
      return { afinidade, perde: Math.floor(v / 2), conta: `Resistente: a metade (${v} ÷ 2)` }
    case 'immune':
      return { afinidade, perde: 0, conta: 'Imune: não perde PV' }
    case 'absorb':
      return { afinidade, perde: -v, conta: `Absorção: recupera ${v} PV` }
    default:
      return { afinidade: null, perde: v, conta: `Sem afinidade: perde ${v}` }
  }
}

/**
 * O dano recebido, com o que os efeitos que duram somam (passo E: Condenar e Trespassar fazem toda
 * fonte causar mais dano) antes da afinidade.
 */
export function danoRecebido(
  d: DadosFu,
  valor: number,
  tipo: TipoDeDano,
  ignorarResistance = false,
  semTipo = false,
): DanoRecebido {
  const aMais = valor > 0 ? danoRecebidoAMais(d) : 0
  const r = danoRecebidoSemEfeitos(d, valor + aMais, tipo, ignorarResistance, semTipo)
  return aMais ? { ...r, conta: `${valor} + ${aMais} (efeitos que duram) · ${r.conta}` } : r
}

/**
 * Aplica o dano recebido e os status do efeito (os imunes ficam de fora). Absorb recupera HP. Quem se
 * rendeu ou se sacrificou não muda.
 */
export function receberDano(
  d: DadosFu,
  valor: number,
  tipo: TipoDeDano,
  opcoes: { ignorarResistance?: boolean; semTipo?: boolean; status?: Status[] } = {},
): Remendo<DadosFu> {
  const r = danoRecebido(d, valor, tipo, opcoes.ignorarResistance, opcoes.semTipo)
  const hp = r.perde >= 0 ? perder(d, 'hp', r.perde) : recuperar(d, 'hp', -r.perde)
  const status = (opcoes.status ?? []).filter((s) => !imuneAoStatus(d, s))
  return {
    ...hp,
    ...(status.length ? { statuses: Object.fromEntries(status.map((s) => [s, true])) } : {}),
  }
}

/** Os status do efeito a que o personagem é imune (para avisar na janela). */
export const statusImunes = (d: DadosFu, status: Status[]) =>
  status.filter((s) => imuneAoStatus(d, s))

// ---------------------------------------------------------------- zero HP (p. 88–89)

/** Pontos de Fabula que quem se rende ganha (p. 89). */
export const FABULA_POINTS_DA_RENDICAO = 2

/** HP em 0 e ainda sem a escolha entre Surrender e Sacrifice. */
export const precisaEscolherNoZero = (d: DadosFu) =>
  d.kind === 'player' && atualDa(d, 'hp') === 0 && !d.conflict.surrendered && !d.conflict.sacrificed

/** Surrender: fica inconsciente até a próxima cena e ganha 2 Fabula Points. */
export const render = (d: DadosFu): Remendo<DadosFu> => ({
  fabulaPoints: Math.min(999, d.fabulaPoints + FABULA_POINTS_DA_RENDICAO),
  conflict: { surrendered: true, guard: false },
})

/** No começo da próxima cena: recupera a consciência e HP até ficar em Crisis. */
export const voltarNaProximaCena = (d: DadosFu): Remendo<DadosFu> => {
  const crisis = limiteDaCrisis(d)
  return {
    conflict: { surrendered: false },
    ...(atualDa(d, 'hp') < crisis ? { hp: { current: crisis } } : {}),
  }
}

/** Sacrifice: o personagem dá a vida (fica marcado; dá para desfazer). */
export const sacrificar = (): Remendo<DadosFu> => ({
  conflict: { sacrificed: true, surrendered: false, guard: false },
})

export const desfazerSacrificio = (): Remendo<DadosFu> => ({ conflict: { sacrificed: false } })

// ---------------------------------------------------------------- descanso (p. 90)

/** IP da Magic Tent (p. 104). */
export const IP_DA_MAGIC_TENT = 4

/** O tipo de dano de cada manancial do Invoker (o de água é gelo). */
export const TIPO_DO_MANANCIAL: Record<string, string> = {
  air: 'air',
  earth: 'earth',
  fire: 'fire',
  bolt: 'bolt',
  water: 'ice',
}

/**
 * Descansar: recupera todo o HP e o MP e todos os status; o Guard acaba. Com a ficha, também zera o
 * que vale até o próximo descanso (benefícios das Atividades de Acampamento, usos únicos da
 * Peculiaridade) e o que vale só na cena.
 */
export const descansar = (d?: DadosFu): Remendo<DadosFu> => ({
  hp: { current: null },
  mp: { current: null },
  statuses: Object.fromEntries(STATUS.map((s) => [s, false])),
  ...(d ? { ...fimDaCena(d), camp: { active: [], done: 0 } } : {}),
  conflict: { guard: false, failEvoked: false },
  ...(d?.quirk ? { quirk: { used: false } } : {}),
})

/**
 * O que acaba com a cena (Atlas Natural e Techno Fantasy): o jardim (a magissemente some), os mananciais da
 * cena, o Rodízio e o que passou do máximo com a Dosagem Precisa volta ao máximo.
 */
export const fimDaCena = (d: DadosFu): Remendo<DadosFu> => ({
  // Evocando Falhas (p. 47) vale uma vez por cena.
  conflict: { failEvoked: false },
  garden: { planted: null, clock: 0, thumbUsed: false, greaterUsed: false },
  invoker: { springs: [], boost: null },
  recipes: { rodizioUsed: false },
  // Atlas Techno Fantasy: o Relógio Mental esvazia, as terioformas acabam (a não ser que a ficha as
  // tenha estendido com 10 MP) e a Peculiaridade Prodigy Inventor volta a valer.
  mentalClock: 0,
  mutant: { active: d.mutant.extended ? d.mutant.active : [], extended: false },
  // Efeitos que duram (passo E): os de cena e os de turno acabam com a cena.
  temporaryEffects: d.temporaryEffects.filter((e) => e.until === 'manual'),
  ...(d.quirk?.catalog === 'prodigy-inventor' ? { quirk: { used: false } } : {}),
  ...(atualDa(d, 'hp') > maximoDa(d, 'hp') ? { hp: { current: null } } : {}),
  ...(atualDa(d, 'mp') > maximoDa(d, 'mp') ? { mp: { current: null } } : {}),
})

/** Dá para armar a Magic Tent: 4 IP. */
export const podeArmarMagicTent = (d: DadosFu) => atualDa(d, 'ip') >= IP_DA_MAGIC_TENT

// ---------------------------------------------------------------- ações de conflito (p. 66–73)

export interface AcaoDeConflito {
  id: string
  nome: string
  resumo: string
}

/** As ações do turno, como lembrete (resumos nossos). */
export const ACOES_DE_CONFLITO: AcaoDeConflito[] = [
  {
    id: 'attack',
    nome: 'Ataque',
    resumo: 'Um ataque com uma arma: teste de Precisão contra a Defesa.',
  },
  { id: 'skill', nome: 'Poder', resumo: 'Usar um poder que pede uma ação.' },
  { id: 'spell', nome: 'Feitiço', resumo: 'Lançar um feitiço que você aprendeu.' },
  {
    id: 'study',
    nome: 'Estudo',
    resumo: 'Descobrir algo sobre alguém: teste aberto, em geral AST + AST.',
  },
  {
    id: 'guard',
    nome: 'Guarda',
    resumo:
      'Uma vez por turno, até o começo do seu próximo turno: Resistente a todo dano, +2 nos testes opostos e pode cobrir uma criatura dos ataques corpo a corpo.',
  },
  {
    id: 'hinder',
    nome: 'Impedimento',
    resumo: 'Teste contra ND 10: no sucesso, o alvo fica atordoado, abalado, lento ou fraco.',
  },
  {
    id: 'objective',
    nome: 'Objetivo',
    resumo: 'Avançar um objetivo do conflito: um teste ou um teste oposto (às vezes com relógio).',
  },
  {
    id: 'inventory',
    nome: 'Inventário',
    resumo: 'Gastar PI para criar e usar um item consumível na hora.',
  },
  {
    id: 'equipment',
    nome: 'Equipamento',
    resumo: 'Trocar itens equipados pelos da mochila (armadura não).',
  },
]
