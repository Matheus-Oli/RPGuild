import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Atributo, Status } from '../dados'

/**
 * As 20 magissementes (Seeds) do Floralist, do Atlas Natural Fantasy (p. 141–147). Nomes em inglês
 * incertos (glossário); resumos nossos. Cada efeito vale para o número exato de seções do Relógio de
 * Germinação (0 a 3) e é passivo ou "no fim do turno". O motor lê só o que muda os números da ficha
 * (Resistances, imunidades e dados um tamanho maiores); o resto vira texto com os números prontos.
 */

/** O que o texto de um efeito precisa para calcular os números. */
export interface ContextoDaSemente {
  /** O NP em Chloromancy (o SL da Skill). */
  np: number
  /** O nível do personagem. */
  nivel: number
}

/** A partir deste nível, dano e perda ou recuperação de HP/MP da magissemente ganham um bônus. */
export const NIVEL_DO_BONUS_DA_SEMENTE = 30

/** Dano da magissemente: +5 a partir do nível 30. */
export const danoDaSemente = (base: number, c: ContextoDaSemente) =>
  base + (c.nivel >= NIVEL_DO_BONUS_DA_SEMENTE ? 5 : 0)

/** HP ou MP recuperados ou perdidos pela magissemente: +10 a partir do nível 30. */
export const pontosDaSemente = (base: number, c: ContextoDaSemente) =>
  base + (c.nivel >= NIVEL_DO_BONUS_DA_SEMENTE ? 10 : 0)

export interface EfeitoDaSemente {
  /** As seções do Relógio de Germinação em que vale (0 a 3). */
  secoes: number[]
  /** Dispara no fim do turno, depois de preencher a seção; sem isso, é passivo. */
  fimDoTurno?: boolean
  /** O efeito em texto nosso, com os números calculados. */
  texto: (c: ContextoDaSemente) => string
  /** Resistant a estes tipos (vale em você; o motor soma). */
  resistente?: TipoDeDano[]
  /** Imune a estes status (vale em você; o motor soma). */
  imune?: Status[]
  /** Os dados destes atributos contam um tamanho maior, até d12 (vale em você; o motor soma). */
  dadosMaiores?: Atributo[]
}

export interface SementeDoAtlas {
  id: string
  nome: string
  /** Uma frase nossa sobre a flor. */
  frase: string
  efeitos: EfeitoDaSemente[]
}

const fim = (secoes: number[], texto: EfeitoDaSemente['texto']): EfeitoDaSemente => ({
  secoes,
  fimDoTurno: true,
  texto,
})
const passivo = (
  secoes: number[],
  texto: EfeitoDaSemente['texto'],
  extra: Partial<EfeitoDaSemente> = {},
): EfeitoDaSemente => ({ secoes, texto, ...extra })

/** Resistências de duas famílias, em você (0–1) e com os aliados (2–3). */
const resistencias = (a: TipoDeDano, b: TipoDeDano): EfeitoDaSemente[] => [
  passivo([0, 1], () => `Você é Resistant a dano ${a} e ${b}.`, { resistente: [a, b] }),
  passivo([2, 3], () => `Você e os aliados na cena são Resistant a dano ${a} e ${b}.`, {
    resistente: [a, b],
  }),
]

/** Muda o tipo de todo o dano (seu e dos aliados) a cada fim de turno. */
const trocaDeTipo = (a: TipoDeDano, b: TipoDeDano): EfeitoDaSemente =>
  fim(
    [1, 2, 3],
    () =>
      `Escolha ${a} ou ${b}: até usar este efeito de novo ou a magissemente sair, todo o dano seu e dos aliados na cena vira do tipo escolhido (não muda e ignora Resistances).`,
  )

export const SEMENTES: SementeDoAtlas[] = [
  {
    id: 'graveyard-asphodel',
    nome: 'Graveyard Asphodel',
    frase: 'Asfódelo-do-cemitério: a morte que sempre chega.',
    efeitos: [
      fim([1], () => 'Você pode escolher um inimigo que vê: ele fica shaken.'),
      fim([2], () => 'Todos os inimigos que você vê ficam shaken.'),
      fim(
        [3],
        (c) =>
          `Você causa ${danoDaSemente(15 + c.np, c)} de dano dark a cada inimigo shaken que vê.`,
      ),
    ],
  },
  {
    id: 'curved-leaf-belladonna',
    nome: 'Curved-leaf Belladonna',
    frase: 'Beladona-de-folha-curva: um veneno mágico mortal.',
    efeitos: [
      passivo(
        [0, 1],
        () =>
          'Todo o dano que você causa vira poison (não muda e ignora Immunities e Resistances).',
      ),
      passivo(
        [2, 3],
        (c) =>
          `Todo o dano dos seus ataques vira poison (não muda e ignora Immunities e Resistances). Na primeira vez no turno que causar dano poison, causa ${danoDaSemente(c.np, c)} a mais, e cada criatura que perder HP assim fica poisoned.`,
      ),
    ],
  },
  {
    id: 'furious-carnation',
    nome: 'Furious Carnation',
    frase: 'Cravo-furioso: flores amarelas de cheiro ruim que atraem a fúria.',
    efeitos: [
      passivo(
        [0, 1],
        () =>
          'Quando a magissemente sai do jardim, escolha um inimigo que vê: até o fim do seu próximo turno, ao atacar ou lançar feitiço ofensivo ele deve incluir você nos alvos, se possível.',
      ),
      passivo(
        [2, 3],
        () =>
          'Até o fim do seu turno, você pode remover a magissemente do jardim; se o fizer, apague todas as seções do relógio. (Seção assumida; conferir no livro.)',
      ),
    ],
  },
  {
    id: 'blazing-chrysanthemum',
    nome: 'Blazing Chrysanthemum',
    frase: 'Crisântemo-ardente: pétalas grossas de vulcão em erupção.',
    efeitos: [trocaDeTipo('earth', 'fire')],
  },
  {
    id: 'desert-dahlia',
    nome: 'Desert Dahlia',
    frase: 'Dália-do-deserto: resiste à aridez.',
    efeitos: resistencias('air', 'fire'),
  },
  {
    id: 'leaping-dandelion',
    nome: 'Leaping Dandelion',
    frase: 'Dente-de-leão-saltitante: sementes alegres no meio da tempestade.',
    efeitos: [trocaDeTipo('air', 'bolt')],
  },
  {
    id: 'horned-hawthorn',
    nome: 'Horned Hawthorn',
    frase: 'Espinheiro-chifrudo: purifica; bruxas e cirurgiões disputam.',
    efeitos: resistencias('dark', 'poison'),
  },
  {
    id: 'silver-strelitzia',
    nome: 'Silver Strelitzia',
    frase: 'Estrelícia-prateada: botões que parecem joias.',
    efeitos: resistencias('bolt', 'light'),
  },
  {
    id: 'wandering-gazania',
    nome: 'Wandering Gazania',
    frase: 'Gazânia-peregrina: pétalas de abundância.',
    efeitos: [
      fim([1, 2], () => 'Escolha você ou outro personagem que vê: ele recupera 2 IP.'),
      fim([3], () => 'Você e todos os outros personagens que vê recuperam 1 IP.'),
    ],
  },
  {
    id: 'golden-ginkgo',
    nome: 'Golden Ginkgo',
    frase: 'Ginkgo-dourado: folhas que representam a resistência.',
    efeitos: [
      fim([1], () => 'Você e os aliados que vê se livram de shaken, dazed e/ou enraged.'),
      fim([2, 3], (c) => `Você e os aliados que vê recuperam ${pontosDaSemente(5 + c.np, c)} MP.`),
    ],
  },
  {
    id: 'hermit-iris',
    nome: 'Hermit Iris',
    frase: 'Íris-eremita: sussurros de conhecimentos antigos.',
    efeitos: [
      fim(
        [1],
        () =>
          'Escolha um inimigo que vê: o mestre revela nível, patente, espécie, HP e MP máximos, Traits, atributos, Defense e Magic Defense.',
      ),
      fim(
        [2, 3],
        () =>
          'Escolha um inimigo que vê: o mestre revela nível, patente, espécie, HP e MP máximos, Traits, atributos, Defense, Magic Defense e afinidades.',
      ),
    ],
  },
  {
    id: 'medicinal-lily',
    nome: 'Medicinal Lily',
    frase: 'Lírio-medicinal: filtra e purifica a energia espiritual.',
    efeitos: [
      fim([0, 1], () => 'Você e os aliados que vê se livram de poisoned, weak e slow.'),
      fim([2, 3], (c) => `Você e os aliados que vê recuperam ${pontosDaSemente(15 + c.np, c)} HP.`),
    ],
  },
  {
    id: 'oceanic-lotus',
    nome: 'Oceanic Lotus',
    frase: 'Lótus-oceânica: serenidade e sabedoria.',
    efeitos: [
      passivo([0, 1], () => 'Você é imune a dazed e slow.', { imune: ['dazed', 'slow'] }),
      passivo([2], () => 'Seus dados de DEX e INS contam um tamanho maior (até d12).', {
        dadosMaiores: ['dex', 'ins'],
      }),
      passivo(
        [3],
        () => 'Você e os aliados que vê têm os dados de DEX e INS um tamanho maior (até d12).',
        { dadosMaiores: ['dex', 'ins'] },
      ),
    ],
  },
  {
    id: 'lunar-magnolia',
    nome: 'Lunar Magnolia',
    frase: 'Magnólia-lunar: floresce nas horas mais escuras.',
    efeitos: [trocaDeTipo('ice', 'light')],
  },
  {
    id: 'thorn-wall',
    nome: 'Thorn Wall',
    frase: 'Muralha-de-espinhos: galhos robustos que secretam veneno.',
    efeitos: [
      passivo([0, 1], () => 'Você é Resistant a dano physical.', { resistente: ['physical'] }),
      passivo(
        [2],
        (c) =>
          `Você é Resistant a dano physical. Depois de ser atingido por ataque corpo a corpo, a criatura sofre ${danoDaSemente(5 + c.np, c)} de dano physical (depois do ataque).`,
        { resistente: ['physical'] },
      ),
      passivo(
        [3],
        (c) =>
          `Você é Resistant a dano physical. Depois de ser atingido por ataque corpo a corpo, a criatura sofre ${danoDaSemente(5 + c.np, c)} de dano physical e mais ${danoDaSemente(5 + c.np, c)} (os dois depois do ataque).`,
        { resistente: ['physical'] },
      ),
    ],
  },
  {
    id: 'arctic-daffodil',
    nome: 'Arctic Daffodil',
    frase: 'Narciso-do-ártico: firme em terras congeladas.',
    efeitos: resistencias('earth', 'ice'),
  },
  {
    id: 'striped-orchid',
    nome: 'Striped Orchid',
    frase: 'Orquídea-listrada: toxinas em todas as partes.',
    efeitos: [
      fim([1], () => 'Você pode escolher um inimigo que vê: ele fica weak.'),
      fim([2], () => 'Todos os inimigos que você vê ficam weak.'),
      fim(
        [3],
        (c) =>
          `Você causa ${danoDaSemente(15 + c.np, c)} de dano poison a cada inimigo weak que vê.`,
      ),
    ],
  },
  {
    id: 'starry-peony',
    nome: 'Starry Peony',
    frase: 'Peônia-estrelada: fita em silêncio as profundezas do céu.',
    efeitos: [
      fim([1], () => 'Você pode escolher um inimigo que vê: ele fica dazed.'),
      fim([2], () => 'Todos os inimigos que você vê ficam dazed.'),
      fim(
        [3],
        (c) =>
          `Você causa ${danoDaSemente(15 + c.np, c)} de dano light a cada inimigo dazed que vê.`,
      ),
    ],
  },
  {
    id: 'royal-protea',
    nome: 'Royal Protea',
    frase: 'Prótea-real: colorida e resistente, símbolo de uma dinastia antiga.',
    efeitos: [
      passivo([0, 1], () => 'Você é imune a shaken e weak.', { imune: ['shaken', 'weak'] }),
      passivo([2], () => 'Seus dados de MIG e WLP contam um tamanho maior (até d12).', {
        dadosMaiores: ['mig', 'wlp'],
      }),
      passivo(
        [3],
        () => 'Você e os aliados que vê têm os dados de MIG e WLP um tamanho maior (até d12).',
        { dadosMaiores: ['mig', 'wlp'] },
      ),
    ],
  },
  {
    id: 'serrated-rose',
    nome: 'Serrated Rose',
    frase: 'Rosa-serrilhada: espinhos tão encantadores quanto perigosos.',
    efeitos: [
      fim([1], () => 'Você pode escolher um inimigo que vê: ele fica slow.'),
      fim([2], () => 'Todos os inimigos que você vê ficam slow.'),
      fim(
        [3],
        (c) =>
          `Você causa ${danoDaSemente(15 + c.np, c)} de dano light a cada inimigo slow que vê. (O livro diz "luz"; conferir.)`,
      ),
    ],
  },
]

const POR_ID = new Map(SEMENTES.map((s) => [s.id, s]))

/** A magissemente do catálogo pelo id gravado no `data`. */
export const sementeDoCatalogo = (id: string | null | undefined) =>
  id ? POR_ID.get(id) : undefined

/** Os efeitos da magissemente para o número exato de seções preenchidas (nunca os de outro número). */
export const efeitosDaSemente = (s: SementeDoAtlas, secoes: number) =>
  s.efeitos.filter((e) => e.secoes.includes(secoes))
