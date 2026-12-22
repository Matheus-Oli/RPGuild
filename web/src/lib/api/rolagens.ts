import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { api } from './client'
import { chaveDaCampanha, type Pessoa } from './campanhas'

export type ModoDaRolagem = 'normal' | 'advantage' | 'disadvantage'

/**
 * `public`: todos veem. `gm_hidden`: a oculta do mestre. `hidden`: escondida por quem rolou (ele e
 * o mestre veem). `gm_blind`: a resposta a um pedido cego (só quem rolou vê, nem o mestre).
 */
export type VisibilidadeDaRolagem = 'public' | 'gm_hidden' | 'hidden' | 'gm_blind'

export interface DadoRolado {
  value: number
  dropped: boolean
  exploded: boolean
  rerolled: boolean
  previousValue?: number
}

/** Um termo da fórmula: um dado (`dice`) ou uma constante. */
export interface TermoDaRolagem {
  notation?: string
  sides?: number
  dice?: DadoRolado[]
  subtotal?: number
  constant?: number
  /** Só na rolagem vista sem os valores (oculta, escondida ou cega): quantos dados. */
  count?: number
  /**
   * Call of Cthulhu: o d100 com dados de bônus ou de penalidade. Cada dado em `dice` é uma dezena
   * já somada às unidades (as mesmas em todos); só um não sai descartado.
   */
  bonusDice?: number
  penaltyDice?: number
}

/** Os níveis de sucesso do d100 do Call of Cthulhu. */
export type NivelDeSucesso = 'critical' | 'extreme' | 'hard' | 'regular' | 'failure' | 'fumble'

/** A dificuldade que o mestre pede no Call of Cthulhu. */
export type Dificuldade = 'regular' | 'hard' | 'extreme'

/**
 * O teste de uma rolagem. Os campos do Call of Cthulhu só vêm quando existem e quando quem recebe
 * pode ver os valores (fora isso, só `type`, `key` e as marcas de forçar).
 */
export interface TesteRolado extends TesteDaRolagem {
  /** O valor da perícia ou característica na hora. */
  target?: number
  /** O nível de sucesso, já com a Sorte gasta (calculado e gravado pelo servidor). */
  level?: NivelDeSucesso
  /** Teste combinado: a segunda perícia, com o nível dela. */
  second?: TesteDaRolagem & { label: string; target: number; level: NivelDeSucesso }
  /** Esta rolagem forçou outra. */
  pushed?: boolean
  pushNote?: string
  pushedFrom?: string
  /** Outra rolagem forçou esta (não dá para forçar de novo nem gastar Sorte). */
  pushedBy?: string
  luckSpent?: number
  levelBeforeLuck?: NivelDeSucesso
  /** Teste de Sanidade com a perda: o servidor rolou o lado do nível. */
  sanityLoss?: PerdaDeSanidade
  /** A dificuldade do teste rolado pela ficha (alcance da arma, primeira conjuração). */
  difficulty?: Dificuldade
  /** Fabula Ultima (`type: "fu_check"`): os dois atributos, na ordem dos dados. */
  attributes?: string[]
  /** Fabula Ultima: a Difficulty Level, se houver. */
  dl?: number
  /** Fabula Ultima: o High Roll (o maior dos dois dados). */
  highRoll?: number
  critical?: boolean
  fumble?: boolean
  /** Fabula Ultima, com `dl`: se passou (já com o Bond). */
  passed?: boolean
  /** Fabula Ultima, Support Check de um Group Check: a força do Bond do apoio com o líder. */
  leaderBond?: number
  /** Fabula Ultima: o Trait invocado para fazer esta rolagem, e quais dados foram refeitos. */
  trait?: { trait: TraitDoCheck; name: string | null; dice: number[] }
  /** Fabula Ultima: o Bond invocado (a força já está no total). */
  bond?: { name: string | null; strength: number }
  /** Fabula Ultima, Critical: a Opportunity escolhida (id da lista do livro, p. 41) e a nota. */
  opportunity?: { choice: string; notes: string | null }
  /** Fabula Ultima, Estudar um NPC (passo 18): o NPC e a faixa do resultado (0 nada, 1 = 7+, 2 = 10+, 3 = 13+). */
  study?: { npcId: string; name: string; tier: number; omnidex?: boolean }
  rerolledFrom?: string
  /** Outra rolagem substituiu esta (Trait invocado). */
  rerolledBy?: string
  /** Fabula Ultima, ataque: a arma, o "n" do dano e o dano gravado (HR + n, nunca abaixo de 0). */
  weapon?: {
    name: string
    damage: number
    damageType: TipoDeDano
    total: number
    /** Arma Magical (Rare Item): o alvo era a Magic Defense. */
    magic?: boolean
    /** Ataque com duas armas (p. 69): o HR conta 0 no dano. */
    noHighRoll?: boolean
    /** Arcano da Espada fundido: o dano não tem tipo (Affinities não contam). */
    untyped?: boolean
  }
  /**
   * Fabula Ultima, ataque contra um alvo do conflito. `hidden`: a Defense dele é escondida, e a
   * rolagem não traz a `dl` (só o `passed`).
   */
  attackTarget?: { id: string; name: string; hidden: boolean }
  /** Fabula Ultima, feitiço ofensivo (Magic Check): o nome e, se causa dano, o "n" e o dano gravado. */
  spell?: { name: string; damage?: number; damageType?: TipoDeDano; total?: number }
  /**
   * Fabula Ultima, feitiço ofensivo contra alvos do conflito: quem foi atingido. `magicDefense` não vem
   * quando o alvo é escondido.
   */
  spellTargets?: {
    id: string
    name: string
    hidden: boolean
    magicDefense?: number
    hit: boolean
  }[]
}

/** Fabula Ultima: os tipos de dano (livro, p. 92). */
export type TipoDeDano =
  'physical' | 'air' | 'bolt' | 'dark' | 'earth' | 'fire' | 'ice' | 'light' | 'poison'

/**
 * Fabula Ultima: um alvo do conflito, que o mestre cadastra na bandeja. `defense` e `magicDefense`
 * vêm null para os jogadores quando o alvo é escondido.
 */
export interface AlvoDoConflito {
  id: string
  name: string
  defense: number | null
  magicDefense: number | null
  hidden: boolean
  /** A ficha da campanha que o alvo representa (Fabula Ultima: os efeitos automáticos chegam a ela). */
  characterId?: string | null
}

/** Troca a lista inteira dos alvos do conflito (só o mestre): `PUT /api/campaigns/{id}/tray/targets`. */
export function trocarAlvosDoConflito(
  campanhaId: string,
  targets: {
    id?: string
    name: string
    defense: number
    magicDefense: number | null
    hidden: boolean
    characterId?: string | null
  }[],
) {
  return api<{ targets: AlvoDoConflito[] }>(`/api/campaigns/${campanhaId}/tray/targets`, {
    method: 'PUT',
    body: { targets },
  })
}

/** Fabula Ultima: os Traits que dá para invocar. */
/** `extra` = o quarto Traço do Villain (NPC; passo 18). */
export type TraitDoCheck = 'identity' | 'theme' | 'origin' | 'extra'

/** Call of Cthulhu: a perda de Sanidade rolada junto do teste. */
export interface PerdaDeSanidade {
  /** A perda pedida, normalizada ("1/1d6"). */
  formula: string
  /** O lado que valeu ("1" no sucesso, "1d6" no fracasso). */
  applied: string
  /** Quanto perdeu. */
  amount: number
  dice: number[]
  /** Desastre: perdeu o máximo do fracasso. */
  max?: boolean
  /** Perdeu 5 ou mais (com a INT enviada): o teste de INT; passar causa a insanidade temporária. */
  intCheck?: { target: number; rolled: number; level: NivelDeSucesso }
}

export interface Rolagem {
  id: string
  campaignId: string
  author: Pessoa
  /** Null na rolagem livre; `id` null se a ficha foi excluída depois. */
  character: { id: string | null; name: string } | null
  source: 'character' | 'tray'
  description: string | null
  formula: string
  finalFormula: string
  mode: ModoDaRolagem
  visibility: VisibilidadeDaRolagem
  check: TesteRolado | null
  results: TermoDaRolagem[]
  total: number | null
  createdAt: string
  /** Quando quem rolou revelou o resultado para a mesa; null (ou sem o campo) se não revelou. */
  revealedAt?: string | null
  /**
   * A cor atual do dado de quem rolou (id de cor pronta ou `#rrggbb`), só no POST e no `RollCreated`;
   * null (ou sem o campo, no histórico) é o padrão.
   */
  diceColor?: string | null
}

export interface PaginaDeRolagens {
  items: Rolagem[]
  nextCursor: string | null
}

/** Os filtros do painel (`characterId`, `userId` só do mestre, `search`, `date` e `free`). */
export interface FiltrosDeRolagens {
  characterId?: string
  userId?: string
  search?: string
  /** `yyyy-MM-dd`, no fuso da API. */
  date?: string
  free?: boolean
}

export const chaveDasRolagens = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'rolagens'] as const

const POR_PAGINA = 30

/** `GET /api/campaigns/{id}/rolls` com cursor. Mestre: tudo; jogador: só as dele. */
export function useRolagens(campanhaId: string, filtros: FiltrosDeRolagens) {
  return useInfiniteQuery({
    queryKey: [...chaveDasRolagens(campanhaId), filtros],
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ limit: String(POR_PAGINA) })
      if (pageParam) query.set('cursor', pageParam)
      if (filtros.characterId) query.set('characterId', filtros.characterId)
      if (filtros.userId) query.set('userId', filtros.userId)
      if (filtros.search?.trim()) query.set('search', filtros.search.trim())
      if (filtros.date) query.set('date', filtros.date)
      if (filtros.free) query.set('free', 'true')
      return api<PaginaDeRolagens>(`/api/campaigns/${campanhaId}/rolls?${query}`, { signal })
    },
    initialPageParam: null as string | null,
    getNextPageParam: (ultima) => ultima.nextCursor,
    refetchOnWindowFocus: true,
  })
}

/** O teste de uma rolagem ou de um pedido (`skill`, `ability`, `saving_throw`, `initiative`). */
export interface TesteDaRolagem {
  type: string
  key: string
}

/** Modo da bandeja: só o mestre muda; ele nunca é barrado. */
export type ModoDaBandeja = 'free' | 'only_on_request' | 'paused'

/**
 * Pedido de teste do mestre. `dc` e `success` só vêm na versão do mestre. O `total` de um chamado
 * vem null quando quem recebe não pode vê-lo (resposta escondida, ou cega, ainda não revelada).
 */
export interface PedidoDeTeste {
  id: string
  check: TesteDoPedido
  status: 'open' | 'closed'
  /** Teste cego: nem o mestre vê o resultado até quem rolou revelar. */
  blind?: boolean
  targets: (Pessoa & {
    /** `characterName`: a ficha com que rolou (no oposto contra um NPC, o nome dele). */
    roll: { id: string; total: number | null; check?: TesteRolado; characterName?: string } | null
    success?: boolean
  })[]
  dc?: number | null
  createdAt: string
  closedAt: string | null
}

/** O `tray` do detalhe da campanha. */
export interface Bandeja {
  mode: ModoDaBandeja
  openBy: Pessoa[]
  rollRequest: PedidoDeTeste | null
  /** Fabula Ultima: os alvos do conflito (vazio fora do conflito e nos outros sistemas). */
  targets?: AlvoDoConflito[]
}

/** Troca o modo da bandeja (só o mestre): `PUT /api/campaigns/{id}/tray`. */
export function mudarModoDaBandeja(campanhaId: string, mode: ModoDaBandeja) {
  return api<{ mode: ModoDaBandeja }>(`/api/campaigns/${campanhaId}/tray`, {
    method: 'PUT',
    body: { mode },
  })
}

/** O teste de um pedido do mestre, com o que é do Call of Cthulhu. */
export interface TesteDoPedido extends TesteDaRolagem {
  label: string
  /** Call of Cthulhu: a dificuldade pedida (todos veem). */
  difficulty?: Dificuldade
  /** Call of Cthulhu, teste combinado: a segunda perícia, comparada com a mesma rolagem. */
  second?: TesteDaRolagem & { label: string }
  /** Call of Cthulhu, teste oposto: o outro lado (um jogador, ou o mestre com um NPC). */
  opposed?: TesteDaRolagem & { label: string; userId: string }
  /** Call of Cthulhu, teste de Sanidade: a perda ("1/1d6"); a resposta rola a mesma. */
  sanityLoss?: string
  /**
   * Call of Cthulhu, combate corpo a corpo (um teste oposto): o papel do lado chamado. Cada lado
   * escolhe com o que rola (o atacante, luta ou arma; o defensor, Esquivar ou contra-atacar).
   */
  combat?: PapelNoCombate
  /**
   * Fabula Ultima (`type: "fu_check"`): a Difficulty Level, que todos veem. Sem ela e sem oposto, é
   * um Open Check. No Group Check, vale para o líder (os apoios rolam contra 10).
   */
  dl?: number
  /** Fabula Ultima: Group Check, com o líder; os outros chamados são os apoios. */
  group?: { leaderId: string }
  /** Fabula Ultima: a Iniciativa do conflito (Group Check de DEX + INS). */
  initiative?: boolean
  /** Fabula Ultima: a DL vai na `dc`, que só o mestre vê. */
  hiddenDl?: boolean
}

/** O papel do lado chamado no combate pedido pelo mestre. */
export type PapelNoCombate = 'attacker' | 'defender'

/** O corpo de `POST /api/campaigns/{id}/roll-requests`. */
export interface NovoPedidoDeTeste {
  check: TesteDoPedido
  userIds: string[]
  dc?: number
  blind?: boolean
}

/** O mestre pede um teste (um aberto por vez: outro dá 409). */
export function pedirTeste(campanhaId: string, pedido: NovoPedidoDeTeste) {
  return api<PedidoDeTeste>(`/api/campaigns/${campanhaId}/roll-requests`, {
    method: 'POST',
    body: pedido,
  })
}

/** O mestre encerra o pedido (já encerrado: 409). */
export function encerrarPedido(campanhaId: string, pedidoId: string) {
  return api<void>(`/api/campaigns/${campanhaId}/roll-requests/${pedidoId}/close`, {
    method: 'POST',
  })
}

/** O `check` enviado: no Call of Cthulhu, com o valor (o servidor grava o nível de sucesso). */
export interface TesteEnviado extends TesteDaRolagem {
  target?: number
  second?: TesteDaRolagem & { label: string; target: number }
  /** Call of Cthulhu, teste de Sanidade: a perda ("1/1d6"), rolada pelo servidor. */
  sanityLoss?: string
  /** Com a perda: a INT, para o servidor rolar o teste de INT se a perda for de 5 ou mais. */
  intTarget?: number
  /** Com o valor: a dificuldade (fica gravada; o alerta mostra se passou). */
  difficulty?: Dificuldade
  /** Fabula Ultima: os dois atributos do Check e a Difficulty Level (opcional). */
  attributes?: string[]
  dl?: number
  /** Fabula Ultima, resposta de um apoio no Group Check: a força do Bond com o líder (1 a 3). */
  leaderBond?: number
  /**
   * Fabula Ultima, ataque: a arma, o "n" do dano (já com os bônus da ficha) e o tipo. `magic`: arma
   * Magical (Rare Item), que mira a Magic Defense do alvo do conflito.
   */
  weapon?: {
    name: string
    damage: number
    damageType: TipoDeDano
    magic?: boolean
    /** Ataque com duas armas (p. 69): o HR conta 0 no dano. */
    noHighRoll?: boolean
    /** Arcano da Espada fundido: o dano não tem tipo (Affinities não contam). */
    untyped?: boolean
  }
  /** Fabula Ultima, ataque: um alvo do conflito (a Defense vem dele; não vai junto da `dl`). */
  targetId?: string
  /** Fabula Ultima, feitiço ofensivo: o nome e, se causa dano, o "n" (HR + n) e o tipo. */
  spell?: { name: string; damage?: number; damageType?: TipoDeDano }
  /** Fabula Ultima, feitiço ofensivo: alvos do conflito (não vai junto da `dl`). */
  targetIds?: string[]
  /** Fabula Ultima, Estudar um NPC (chave `study`, INS + INS, sem `dl`): a ficha do NPC em cena. */
  studyNpc?: string
}

/** O que só o Call of Cthulhu manda: dados de bônus e de penalidade e o forçar. */
export interface ExtrasDoD100 {
  bonusDice?: number
  penaltyDice?: number
  /** A rolagem fracassada que esta força. */
  pushedFrom?: string
  pushNote?: string
}

/** O corpo de `POST /api/campaigns/{id}/rolls` feito pela ficha. */
export interface RolagemPelaFicha extends ExtrasDoD100 {
  characterId: string
  description: string
  formula: string
  mode: ModoDaRolagem
  /** `hidden`: escondida (você e o mestre veem). */
  visibility?: 'public' | 'hidden'
  check?: TesteEnviado
  rollRequestId?: string
}

/** Rola pela ficha: `POST /api/campaigns/{id}/rolls` com `source: "character"`. */
export function rolarPelaFicha(campanhaId: string, corpo: RolagemPelaFicha) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls`, {
    method: 'POST',
    body: { ...corpo, source: 'character' },
  })
}

export const chaveDasRolagensDaFicha = (fichaId: string) => ['ficha', fichaId, 'rolagens'] as const

/** O histórico da ficha (`GET /api/characters/{id}/rolls` com cursor), para o dono e o mestre. */
export function useRolagensDaFicha(fichaId: string) {
  return useInfiniteQuery({
    queryKey: chaveDasRolagensDaFicha(fichaId),
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ limit: '20' })
      if (pageParam) query.set('cursor', pageParam)
      return api<PaginaDeRolagens>(`/api/characters/${fichaId}/rolls?${query}`, { signal })
    },
    initialPageParam: null as string | null,
    getNextPageParam: (ultima) => ultima.nextCursor,
    refetchOnWindowFocus: false,
  })
}

/** O corpo de `POST /api/campaigns/{id}/rolls` feito pela bandeja (com ficha ou dados livres). */
export interface RolagemPelaBandeja extends ExtrasDoD100 {
  characterId?: string
  description?: string
  formula: string
  mode: ModoDaRolagem
  /** `gm_hidden` só o mestre usa; `hidden` é a escondida do jogador. */
  visibility: 'public' | 'gm_hidden' | 'hidden'
  check?: TesteEnviado
  rollRequestId?: string
}

/** Rola pela bandeja: `POST /api/campaigns/{id}/rolls` com `source: "tray"` (espera de 4 s na API). */
export function rolarPelaBandeja(campanhaId: string, corpo: RolagemPelaBandeja) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls`, {
    method: 'POST',
    body: { ...corpo, source: 'tray' },
  })
}

/** Um item do histórico curto da bandeja: uma rolagem ou um pedido de teste encerrado. */
export type ItemDoFeed =
  { type: 'roll'; roll: Rolagem } | { type: 'roll_request'; rollRequest: PedidoDeTeste }

export const chaveDoFeedDaBandeja = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'bandeja', 'feed'] as const

/** O histórico curto da bandeja (`GET /api/campaigns/{id}/rolls/feed`); só busca com ela aberta. */
export function useFeedDaBandeja(campanhaId: string, aberta: boolean) {
  return useQuery({
    queryKey: chaveDoFeedDaBandeja(campanhaId),
    queryFn: ({ signal }) =>
      api<ItemDoFeed[]>(`/api/campaigns/${campanhaId}/rolls/feed?limit=20`, { signal }),
    enabled: aberta,
    // Fechada, a bandeja não recebe as rolagens dos outros: ao abrir, busca de novo.
    staleTime: 0,
    refetchOnWindowFocus: false,
  })
}

/** Rolagem vista sem os valores (oculta, escondida ou cega, ainda não revelada): `total` null. */
export const semValores = (r: Rolagem) => r.visibility !== 'public' && r.total === null

/** Ainda escondida da mesa: não é pública e quem rolou não revelou. */
export const escondidaDaMesa = (r: Rolagem) => r.visibility !== 'public' && !r.revealedAt

/** Só quem rolou revela, e só o que ainda está escondido. */
export const podeRevelar = (r: Rolagem, meuId: string | undefined) =>
  !!meuId && r.author.userId === meuId && escondidaDaMesa(r)

/** A etiqueta da rolagem não pública ("OCULTA", "ESCONDIDA", "CEGA", "REVELADA"); null na pública. */
export function etiquetaDaVisibilidade(r: Rolagem): { texto: string; dica: string } | null {
  if (r.visibility === 'public') return null
  if (r.revealedAt) return { texto: 'REVELADA', dica: 'Escondida, depois revelada por quem rolou.' }
  if (r.visibility === 'gm_hidden') return { texto: 'OCULTA', dica: 'Só o mestre vê o resultado.' }
  if (r.visibility === 'gm_blind')
    return { texto: 'CEGA', dica: 'Teste cego: só quem rolou vê o resultado, nem o mestre.' }
  return { texto: 'ESCONDIDA', dica: 'Só quem rolou e o mestre veem o resultado.' }
}

/** Quem rolou revela o resultado para todos (não tem volta): `POST .../rolls/{id}/reveal`. */
export function revelarRolagem(campanhaId: string, rolagemId: string) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls/${rolagemId}/reveal`, { method: 'POST' })
}

/**
 * Call of Cthulhu: quem rolou gasta pontos de Sorte para baixar o resultado (`POST
 * .../rolls/{id}/luck`). O nível muda para todos; a Sorte da ficha quem baixa é a ficha.
 */
export function gastarSorte(campanhaId: string, rolagemId: string, points: number) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls/${rolagemId}/luck`, {
    method: 'POST',
    body: { points },
  })
}

/**
 * Fabula Ultima: quem rolou invoca um Trait e rola de novo os dados escolhidos (`POST
 * .../rolls/{id}/trait`). Devolve a rolagem nova; o Fabula Point quem desconta é a ficha.
 */
export function invocarTrait(
  campanhaId: string,
  rolagemId: string,
  corpo: { trait: TraitDoCheck; name?: string; dice: number[] },
) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls/${rolagemId}/trait`, {
    method: 'POST',
    body: corpo,
  })
}

/**
 * Fabula Ultima: quem rolou soma a força de um Bond ao total (`POST .../rolls/{id}/bond`), uma vez
 * por Check. O Fabula Point quem desconta é a ficha.
 */
export function invocarBond(
  campanhaId: string,
  rolagemId: string,
  corpo: { name?: string; strength: number },
) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls/${rolagemId}/bond`, {
    method: 'POST',
    body: corpo,
  })
}

/**
 * Fabula Ultima: quem tirou o Critical anota a Opportunity escolhida (`POST .../rolls/{id}/opportunity`);
 * dá para trocar enquanto o Check não for rolado de novo.
 */
export function anotarOportunidade(
  campanhaId: string,
  rolagemId: string,
  corpo: { choice: string; notes?: string },
) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls/${rolagemId}/opportunity`, {
    method: 'POST',
    body: corpo,
  })
}

/** O que o Estudo de uma rolagem libera da ficha do NPC (`GET .../rolls/{id}/study`; cada faixa soma à anterior). */
export interface NpcEstudado {
  npcId: string
  name: string
  tier: number
  rank?: 'soldier' | 'elite' | 'champion'
  species?: string
  hpMax?: number
  mpMax?: number
  traits?: string[]
  attributes?: Record<'dex' | 'ins' | 'mig' | 'wlp', number>
  defense?: number
  magicDefense?: number
  affinities?: Record<string, 'vulnerable' | 'resistant' | 'immune' | 'absorb'>
  attacks?: {
    name: string
    attributes: [string, string]
    accuracy: number
    damage: number
    damageType: string
    ranged: boolean
    notes: string
  }[]
  spells?: {
    name: string
    cost: number
    target: string
    damage: number | null
    damageType: string
    effect: string
  }[]
}

export function buscarEstudo(campanhaId: string, rolagemId: string) {
  return api<NpcEstudado>(`/api/campaigns/${campanhaId}/rolls/${rolagemId}/study`)
}

/** Os dados lançados de uma rolagem, na ordem, com os lados de cada um. */
export const dadosDaRolagem = (r: Rolagem) =>
  r.results.flatMap((t) => (t.dice ?? []).map((d) => ({ ...d, lados: t.sides ?? 0 })))

/** Rolagem livre pela bandeja (sem ficha): `POST /api/campaigns/{id}/rolls`. */
export function rolarLivre(campanhaId: string, formula: string, description: string | null) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls`, {
    method: 'POST',
    body: { source: 'tray', formula, description },
  })
}

/**
 * Rolagem sem ficha feita fora da bandeja (`source: "character"`, sem a espera de 4 s): os
 * atributos do assistente de criação, antes de a ficha existir.
 */
export function rolarSemFicha(campanhaId: string, formula: string, description: string) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls`, {
    method: 'POST',
    body: { source: 'character', formula, description },
  })
}
