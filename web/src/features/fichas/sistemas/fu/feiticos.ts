import { FEITICOS_DE_NPC, FEITICOS_DE_NPC_OFENSIVOS, feiticoDeNpcDoCatalogo } from './npc/catalogo'
import type { TipoDeDano } from '@/lib/api/rolagens'
import type { DadosFu } from './dados'
import { slTotal, temHeroica } from './motor'

/**
 * Os feitiços das classes do livro básico (p. 114–117, 188–189, 192–193 e 198–199): Elementalist,
 * Entropist e Spiritist. Nomes como no livro da Jambô (decisão do Matheus, 17/12/2026; o inglês fica
 * no glossário); os resumos são nossos. Os feitiços do Chimerist vêm dos NPCs (passo 18): por
 * enquanto, entram como feitiço livre.
 */

export type ClasseQueConjura = 'elementalist' | 'entropist' | 'spiritist'

export interface FeiticoDoCatalogo {
  /** A chave gravada no `data` (`spells[].catalog`). Nunca mude. */
  id: string
  classe: ClasseQueConjura
  nome: string
  /** O MP (por alvo, com `porAlvo`). */
  mp: number
  /** "10 × A": o custo vezes o número de alvos. */
  porAlvo?: boolean
  /** Custo escolhido em passos de 10, até este máximo (Apostar). */
  mpAte?: number
  /** O alvo como no livro ("Até três criaturas"). */
  alvo: string
  /** Até quantas criaturas (0 = pessoal, especial ou uma arma). */
  maxAlvos: number
  duracao: 'Instantânea' | 'Cena'
  ofensivo: boolean
  /** Dano: HR + n, do tipo. */
  dano?: { n: number; tipo: TipoDeDano }
  resumo: string
}

const UMA = 'Uma criatura'
const TRES = 'Até três criaturas'
const f = (x: FeiticoDoCatalogo) => x

export const FEITICOS: FeiticoDoCatalogo[] = [
  // ------------------------------------------------ Elementalist (p. 188–189)
  f({
    id: 'elemental-weapon',
    classe: 'elementalist',
    nome: 'Arma Elemental',
    mp: 10,
    alvo: 'Uma arma',
    maxAlvos: 0,
    duracao: 'Cena',
    ofensivo: false,
    resumo:
      'A arma equipada de uma criatura voluntária passa a causar dano de ar, raio, terra, fogo ou gelo (à escolha). Se a arma é sua, faz um ataque livre com ela na mesma ação.',
  }),
  f({
    id: 'flare',
    classe: 'elementalist',
    nome: 'Clarão',
    mp: 20,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Instantânea',
    ofensivo: true,
    dano: { n: 25, tipo: 'fire' },
    resumo: 'Um raio de fogo: RA + 25 de dano de fogo, que ignora Resistência.',
  }),
  f({
    id: 'fulgur',
    classe: 'elementalist',
    nome: 'Fulgur',
    mp: 10,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Instantânea',
    ofensivo: true,
    dano: { n: 15, tipo: 'bolt' },
    resumo:
      'Uma onda de raios: RA + 15 de dano de raio em cada alvo atingido. Oportunidade: os atingidos ficam atordoados.',
  }),
  f({
    id: 'glacies',
    classe: 'elementalist',
    nome: 'Glacies',
    mp: 10,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Instantânea',
    ofensivo: true,
    dano: { n: 15, tipo: 'ice' },
    resumo:
      'Uma camada de gelo: RA + 15 de dano de gelo em cada alvo atingido. Oportunidade: os atingidos ficam lentos.',
  }),
  f({
    id: 'soaring-strike',
    classe: 'elementalist',
    nome: 'Golpe de Sobrevoo',
    mp: 10,
    alvo: 'Pessoal',
    maxAlvos: 0,
    duracao: 'Instantânea',
    ofensivo: false,
    resumo:
      'Ataque livre com a arma corpo a corpo equipada, que alcança até quem voa. Com espada, lança ou luta, +5 de dano. Alvo voador atingido pousa na hora.',
  }),
  f({
    id: 'iceberg',
    classe: 'elementalist',
    nome: 'Iceberg',
    mp: 20,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Instantânea',
    ofensivo: true,
    dano: { n: 25, tipo: 'ice' },
    resumo: 'Um pilar de gelo: RA + 25 de dano de gelo, que ignora Resistência.',
  }),
  f({
    id: 'ignis',
    classe: 'elementalist',
    nome: 'Ignis',
    mp: 10,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Instantânea',
    ofensivo: true,
    dano: { n: 15, tipo: 'fire' },
    resumo:
      'Uma chuva de fogo: RA + 15 de dano de fogo em cada alvo atingido. Oportunidade: os atingidos ficam abalados.',
  }),
  f({
    id: 'elemental-shroud',
    classe: 'elementalist',
    nome: 'Mortalha Elemental',
    mp: 5,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Cena',
    ofensivo: false,
    resumo: 'Os alvos ganham Resistência a ar, raio, terra, fogo ou gelo (um tipo, à escolha).',
  }),
  f({
    id: 'boulder',
    classe: 'elementalist',
    nome: 'Pedregulho',
    mp: 20,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Instantânea',
    ofensivo: true,
    dano: { n: 25, tipo: 'earth' },
    resumo: 'Uma rocha enorme: RA + 25 de dano de terra, que ignora Resistência.',
  }),
  f({
    id: 'thunderbolt',
    classe: 'elementalist',
    nome: 'Raio',
    mp: 20,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Instantânea',
    ofensivo: true,
    dano: { n: 25, tipo: 'bolt' },
    resumo: 'Um relâmpago: RA + 25 de dano de raio, que ignora Resistência.',
  }),
  f({
    id: 'terra',
    classe: 'elementalist',
    nome: 'Terra',
    mp: 10,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Instantânea',
    ofensivo: true,
    dano: { n: 15, tipo: 'earth' },
    resumo:
      'Pontas de pedra: RA + 15 de dano de terra em cada alvo atingido; não alcança quem está no ar. Oportunidade: os atingidos fazem uma ação a menos no próximo turno.',
  }),
  f({
    id: 'ventus',
    classe: 'elementalist',
    nome: 'Ventus',
    mp: 10,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Instantânea',
    ofensivo: true,
    dano: { n: 15, tipo: 'air' },
    resumo:
      'Ventos fortes: RA + 15 de dano de ar em cada alvo atingido. Oportunidade: os voadores atingidos pousam.',
  }),
  f({
    id: 'vortex',
    classe: 'elementalist',
    nome: 'Vórtice',
    mp: 20,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Cena',
    ofensivo: true,
    dano: { n: 25, tipo: 'air' },
    resumo: 'Ventos de alta pressão: RA + 25 de dano de ar, que ignora Resistência.',
  }),

  // ------------------------------------------------ Entropist (p. 192–193)
  f({
    id: 'acceleration',
    classe: 'entropist',
    nome: 'Aceleração',
    mp: 20,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Cena',
    ofensivo: false,
    resumo:
      'No fim de cada turno, o alvo pode fazer um ataque livre ou lançar um feitiço de até 10 PM sem gastar ação (pagando o PM). Acaba no segundo uso.',
  }),
  f({
    id: 'anomaly',
    classe: 'entropist',
    nome: 'Anomalia',
    mp: 20,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Cena',
    ofensivo: true,
    resumo:
      'Dano de um tipo que o alvo absorve ou a que é imune passa a ser Vulnerabilidade; acaba na primeira vez.',
  }),
  f({
    id: 'gamble',
    classe: 'entropist',
    nome: 'Apostar',
    mp: 10,
    mpAte: 20,
    alvo: 'Especial',
    maxAlvos: 0,
    duracao: 'Instantânea',
    ofensivo: false,
    resumo:
      'Role o dado atual de VON uma vez por 10 PM gastos e escolha um resultado: 1 perde metade do PV e do PM; 2–3 todos na cena ficam envenenados; 4–6 todos ficam lentos; 7–8 até três criaturas recuperam 50 PV e todas as condições; 9+ 30 de dano (tipo num d6: ar, raio, trevas, terra, fogo, veneno) em quantas criaturas quiser.',
  }),
  f({
    id: 'dark-weapon',
    classe: 'entropist',
    nome: 'Arma das Trevas',
    mp: 5,
    alvo: 'Uma arma equipada',
    maxAlvos: 0,
    duracao: 'Cena',
    ofensivo: false,
    resumo:
      'A arma equipada de uma criatura voluntária passa a causar dano de trevas. Se a arma é sua, faz um ataque livre com ela na mesma ação.',
  }),
  f({
    id: 'dispel',
    classe: 'entropist',
    nome: 'Dissipar',
    mp: 10,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Instantânea',
    ofensivo: false,
    resumo: 'Acaba com os feitiços de duração Cena que estão no alvo.',
  }),
  f({
    id: 'drain-spirit',
    classe: 'entropist',
    nome: 'Drenar Espírito',
    mp: 5,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Instantânea',
    ofensivo: true,
    resumo: 'O alvo perde RA + 20 PM, e você recupera metade do que ele perdeu de fato.',
  }),
  f({
    id: 'drain-vigor',
    classe: 'entropist',
    nome: 'Drenar Vigor',
    mp: 10,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Instantânea',
    ofensivo: true,
    dano: { n: 15, tipo: 'dark' },
    resumo: 'RA + 15 de dano de trevas, e você recupera metade do PV que o alvo perdeu de fato.',
  }),
  f({
    id: 'divination',
    classe: 'entropist',
    nome: 'Divinação',
    mp: 10,
    alvo: 'Pessoal',
    maxAlvos: 0,
    duracao: 'Cena',
    ofensivo: false,
    resumo:
      'Duas vezes na cena, força uma criatura que você vê a rolar de novo os dois dados de um teste (não vale em sucesso crítico nem falha crítica).',
  }),
  f({
    id: 'reflect',
    classe: 'entropist',
    nome: 'Espelhar',
    mp: 10,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Cena',
    ofensivo: false,
    resumo:
      'O próximo feitiço ofensivo lançado contra o alvo volta para quem o lançou; aí o feitiço acaba.',
  }),
  f({
    id: 'stop',
    classe: 'entropist',
    nome: 'Parar',
    mp: 10,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Instantânea',
    ofensivo: true,
    resumo: 'O alvo faz uma ação a menos no próximo turno dele.',
  }),
  f({
    id: 'umbra',
    classe: 'entropist',
    nome: 'Umbra',
    mp: 10,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Instantânea',
    ofensivo: true,
    dano: { n: 15, tipo: 'dark' },
    resumo:
      'Energia das trevas: RA + 15 de dano de trevas em cada alvo atingido. Oportunidade: os atingidos ficam fracos.',
  }),
  f({
    id: 'omega',
    classe: 'entropist',
    nome: 'Ômega',
    mp: 15,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Instantânea',
    ofensivo: true,
    resumo: 'O alvo perde 20 PV + metade do nível dele (não é dano, não tem tipo).',
  }),

  // ------------------------------------------------ Spiritist (p. 198–199)
  f({
    id: 'hallucination',
    classe: 'spiritist',
    nome: 'Alucinação',
    mp: 5,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Instantânea',
    ofensivo: true,
    resumo: 'Cada alvo atingido fica abalado ou atordoado (um dos dois, à escolha).',
  }),
  f({
    id: 'soul-weapon',
    classe: 'spiritist',
    nome: 'Arma Espiritual',
    mp: 5,
    alvo: 'Uma arma equipada',
    maxAlvos: 0,
    duracao: 'Cena',
    ofensivo: false,
    resumo:
      'A arma equipada de uma criatura voluntária passa a causar dano de luz. Se a arma é sua, faz um ataque livre com ela na mesma ação.',
  }),
  f({
    id: 'aura',
    classe: 'spiritist',
    nome: 'Aura',
    mp: 5,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Cena',
    ofensivo: false,
    resumo:
      'A Defesa Mágica dos alvos vira 12 (13 a partir do seu nível 20, 14 a partir do 40), se a deles for menor.',
  }),
  f({
    id: 'barrier',
    classe: 'spiritist',
    nome: 'Barreira',
    mp: 5,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Cena',
    ofensivo: false,
    resumo:
      'A Defesa dos alvos vira 12 (13 a partir do seu nível 20, 14 a partir do 40), se a deles for menor.',
  }),
  f({
    id: 'spiritual-bastion',
    classe: 'spiritist',
    nome: 'Bastião Espiritual',
    mp: 5,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Cena',
    ofensivo: false,
    resumo: 'Os alvos ganham Resistência a luz, trevas ou veneno (um tipo, à escolha).',
  }),
  f({
    id: 'heal',
    classe: 'spiritist',
    nome: 'Curar',
    mp: 10,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Instantânea',
    ofensivo: false,
    resumo: 'Cada alvo recupera 40 PV (50 a partir do seu nível 20, 60 a partir do 40).',
  }),
  f({
    id: 'awaken',
    classe: 'spiritist',
    nome: 'Despertar',
    mp: 20,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Cena',
    ofensivo: false,
    resumo: 'Um atributo do alvo (à escolha) conta como um tamanho de dado maior, até d12.',
  }),
  f({
    id: 'enrage',
    classe: 'spiritist',
    nome: 'Enfurecer',
    mp: 10,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Instantânea',
    ofensivo: true,
    resumo:
      'O alvo fica enfurecido e não pode usar Guarda nem Feitiço até o fim do próximo turno dele.',
  }),
  f({
    id: 'lux',
    classe: 'spiritist',
    nome: 'Lux',
    mp: 10,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Instantânea',
    ofensivo: true,
    dano: { n: 15, tipo: 'light' },
    resumo:
      'Raios de luz: RA + 15 de dano de luz em cada alvo atingido. Oportunidade: os atingidos ficam atordoados.',
  }),
  f({
    id: 'mercy',
    classe: 'spiritist',
    nome: 'Piedade',
    mp: 20,
    alvo: UMA,
    maxAlvos: 1,
    duracao: 'Cena',
    ofensivo: false,
    resumo: 'Na primeira vez que o alvo cairia a 0 PV, fica com 1 PV; aí o feitiço acaba.',
  }),
  f({
    id: 'cleanse',
    classe: 'spiritist',
    nome: 'Purificar',
    mp: 5,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Instantânea',
    ofensivo: false,
    resumo: 'Os alvos se livram de todas as condições.',
  }),
  f({
    id: 'reinforce',
    classe: 'spiritist',
    nome: 'Reforçar',
    mp: 5,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Cena',
    ofensivo: false,
    resumo: 'Os alvos ficam imunes a uma condição (à escolha).',
  }),
  f({
    id: 'torpor',
    classe: 'spiritist',
    nome: 'Torpor',
    mp: 5,
    porAlvo: true,
    alvo: TRES,
    maxAlvos: 3,
    duracao: 'Instantânea',
    ofensivo: true,
    resumo: 'Cada alvo atingido fica fraco ou lento (um dos dois, à escolha).',
  }),
]

export const feiticoDoCatalogo = (id: string | null | undefined) =>
  id ? FEITICOS.find((x) => x.id === id) : undefined

/** A Skill que ensina os feitiços de cada classe (um feitiço por SL). */
export const SKILL_DOS_FEITICOS: Record<
  ClasseQueConjura,
  { id: string; nome: string; classe: string }
> = {
  elementalist: { id: 'elemental-magic', nome: 'Magia Elemental', classe: 'Elementalista' },
  entropist: { id: 'entropic-magic', nome: 'Magia Entrópica', classe: 'Entropista' },
  spiritist: { id: 'spiritual-magic', nome: 'Magia Espiritual', classe: 'Espiritualista' },
}

export const CLASSES_QUE_CONJURAM = Object.keys(SKILL_DOS_FEITICOS) as ClasseQueConjura[]

/** Quantos feitiços a Heroic Skill Extra Spells ensina (de uma lista só). */
export const FEITICOS_EXTRAS = 2

export type FeiticoDaFicha = DadosFu['spells'][number]

const daClasse = (d: DadosFu, c: ClasseQueConjura) =>
  d.spells.filter((s) => s.catalog && feiticoDoCatalogo(s.catalog)?.classe === c)

/**
 * As vagas de feitiço de cada lista: o SL da Skill da classe; com Extra Spells, mais 2 numa lista só
 * (a primeira que passar do SL).
 */
export function vagasDeFeiticos(d: DadosFu) {
  const extras = temHeroica(d, 'extra-spells') ? FEITICOS_EXTRAS : 0
  const linhas = CLASSES_QUE_CONJURAM.map((c) => ({
    classe: c,
    sl: slTotal(d, SKILL_DOS_FEITICOS[c].id),
    aprendidos: daClasse(d, c).length,
  }))
  const comExtras = linhas.find((l) => l.aprendidos > l.sl)?.classe
  return linhas.map((l) => {
    const extra = extras && (!comExtras || comExtras === l.classe) ? extras : 0
    return { ...l, extra, limite: l.sl + extra }
  })
}

/** Por que não dá para aprender este feitiço (ou null). */
export function motivoParaNaoAprender(d: DadosFu, x: FeiticoDoCatalogo): string | null {
  if (d.spells.some((s) => s.catalog === x.id)) return 'já aprendido'
  const linha = vagasDeFeiticos(d).find((l) => l.classe === x.classe)
  if (!linha || linha.limite === 0) return `requer ${SKILL_DOS_FEITICOS[x.classe].nome}`
  if (linha.aprendidos >= linha.limite)
    return `já são ${linha.limite} (NP de ${SKILL_DOS_FEITICOS[x.classe].nome})`
  return null
}

/** O feitiço do livro como vai para o `data`. */
export const feiticoParaAFicha = (x: FeiticoDoCatalogo): FeiticoDaFicha => ({
  id: crypto.randomUUID(),
  catalog: x.id,
  className: x.classe,
  name: x.nome,
  mp: x.mp,
  target: x.alvo,
  duration: x.duracao,
  offensive: x.ofensivo,
  notes: '',
  damage: null,
  damageType: null,
})

/** Os números de um feitiço da ficha: os do livro, ou os escritos no feitiço livre. */
export function numerosDoFeitico(s: FeiticoDaFicha) {
  const x = feiticoDoCatalogo(s.catalog)
  if (x)
    return {
      nome: x.nome,
      mp: x.mp,
      porAlvo: !!x.porAlvo,
      mpAte: x.mpAte ?? null,
      alvo: x.alvo,
      maxAlvos: x.maxAlvos,
      duracao: x.duracao,
      ofensivo: x.ofensivo,
      dano: x.dano ?? null,
      resumo: x.resumo,
      classe: SKILL_DOS_FEITICOS[x.classe].classe,
    }
  // Feitiço de NPC da Peculiaridade Arboreal (`catalog` = "npc:<id>"): os campos escritos valem, e o "× A" do livro.
  const npc = s.catalog?.startsWith(PREFIXO_NPC) ? feiticoDeNpcDoCatalogo(s.catalog.slice(4)) : null
  return {
    nome: s.name.trim() || 'Feitiço',
    mp: s.mp,
    porAlvo: !!npc?.porAlvo,
    mpAte: null,
    alvo: s.target,
    maxAlvos: npc?.porAlvo ? 3 : 1,
    duracao: s.duration,
    ofensivo: s.offensive,
    dano: s.damage != null && s.damageType ? { n: s.damage, tipo: s.damageType } : null,
    resumo: s.notes,
    classe: s.className,
  }
}

/** O custo total: por alvo vezes os alvos, ou o escolhido (Apostar), ou o fixo. */
export function custoDoFeitico(
  s: FeiticoDaFicha,
  { alvos = 1, mp }: { alvos?: number; mp?: number } = {},
) {
  const n = numerosDoFeitico(s)
  if (n.mpAte != null) return Math.min(n.mpAte, Math.max(n.mp, mp ?? n.mp))
  return n.porAlvo ? n.mp * Math.max(1, Math.min(n.maxAlvos, alvos)) : n.mp
}

/** Um feitiço livre novo (Chimerist, feitiço dado pelo mestre, um que o grupo criou). */
export const feiticoLivre = (): FeiticoDaFicha => ({
  id: crypto.randomUUID(),
  catalog: null,
  className: '',
  name: '',
  mp: 10,
  target: UMA,
  duration: 'Instantânea',
  offensive: false,
  notes: '',
  damage: null,
  damageType: null,
})

// ---------------------------------------------------------------- Arboreal (Atlas High Fantasy, p. 116)

/** O prefixo do `catalog` de um Feitiço de NPC aprendido pela Peculiaridade Arboreal. */
export const PREFIXO_NPC = 'npc:'

/** Feitiço de NPC (do Arboreal) na ficha: livre para personalizar, com o "× A" do livro. */
export const ehFeiticoDeNpc = (s: FeiticoDaFicha) => !!s.catalog?.startsWith(PREFIXO_NPC)

/** O Arboreal aprende um Feitiço de NPC (livro básico, pp. 310–311), menos Devastation. */
export const FEITICOS_DO_ARBOREO = FEITICOS_DE_NPC.filter((f) => f.id !== 'devastation')

/** O Feitiço de NPC como vai para a ficha: nome, PM, alvo e texto do livro; o tipo de dano a pessoa escolhe. */
export const feiticoDeNpcParaAFicha = (
  id: string,
  classe: string = 'Arbóreo',
): FeiticoDaFicha | null => {
  const x = feiticoDeNpcDoCatalogo(id)
  if (!x || x.id === 'devastation') return null
  return {
    id: crypto.randomUUID(),
    catalog: PREFIXO_NPC + x.id,
    className: classe,
    name: x.nome,
    mp: x.pm,
    target: x.alvo,
    duration: x.duracao,
    offensive: FEITICOS_DE_NPC_OFENSIVOS.has(x.id),
    notes: x.texto,
    damage: x.dano,
    damageType: null,
  }
}

/** O nome gravado no feitiço de NPC da Talking Beast (Atlas Natural Fantasy, p. 124). */
export const CLASSE_DA_FERA = 'Fera Falante'

/** Feitiço de NPC da Talking Beast: o Magic Check é MIG + WLP. */
export const ehFeiticoDaFera = (s: FeiticoDaFicha) =>
  ehFeiticoDeNpc(s) && s.className === CLASSE_DA_FERA

/** Sob a luz do sol o feitiço do Arboreal custa 5 MP a menos (mínimo 0). */
export const DESCONTO_DO_SOL = 5
