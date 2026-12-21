import type { TipoDeDano } from '@/lib/api/rolagens'
import type { DadosFu, Status } from './dados'
import { deDano } from './textos'

/**
 * Os Arcanos do Arcanist (livro básico, p. 178–183). Nomes como no livro da Jambô; os textos são
 * resumos nossos. Invocar custa 40 MP e uma ação; fundido, o Arcanist tem os benefícios de fundir
 * até dispensar; o efeito de dispensar só vale na dispensa voluntária. Este arquivo não importa o
 * motor (o motor lê o Arcano invocado daqui).
 */

/** O que o motor soma enquanto o Arcano está invocado (decisão do Matheus, 17/12/2026). */
export interface EfeitoDeFundir {
  defense?: number
  magicDefense?: number
  /** O dado de INS conta como um tamanho maior (máximo d12). */
  insMaior?: boolean
  /** Dano a mais nos ataques. */
  danoDosAtaques?: number
  /** Resistant a estes tipos de dano (passo 9). */
  resistente?: TipoDeDano[]
  /** Imune a estes status (passo 9). */
  imuneA?: Status[]
}

export interface ArcanoDoCatalogo {
  /** A chave gravada no `data` (`arcana.bound[].catalog`). Nunca mude. */
  id: string
  nome: string
  dominios: string
  fundir: string
  efeito?: EfeitoDeFundir
  /** O efeito de dispensar, com o dano (ou a cura) já pelo nível. */
  dispensar: (nivel: number) => string
}

/** Dano de dispensar: 30, +10 a partir do nível 20 e +20 a partir do 40 (p. 180). */
export const danoDeDispensar = (nivel: number) => 30 + (nivel >= 40 ? 20 : nivel >= 20 ? 10 : 0)
const curaDoCarvalho = (nivel: number) => (nivel >= 40 ? 60 : nivel >= 20 ? 50 : 40)

const danoEmTodos = (nome: string, tipo: string) => (nivel: number) =>
  `${nome}: ${danoDeDispensar(nivel)} de dano ${deDano(tipo)} em quantas criaturas você quiser, entre as que vê (ignora Resistência).`

export const ARCANOS: ArcanoDoCatalogo[] = [
  {
    id: 'sword',
    nome: 'Arcano da Espada',
    dominios: 'conquista, heroísmo, liderança',
    fundir:
      'Seus ataques causam +5 de dano e o dano deles perde o tipo (afinidades não contam). Num ataque, pode dar multi (quantos alvos quiser); aí o Arcano é dispensado depois do ataque, sem o efeito de dispensar.',
    efeito: { danoDosAtaques: 5 },
    dispensar: () => 'Sem efeito de dispensar.',
  },
  {
    id: 'forge',
    nome: 'Arcano da Forja',
    dominios: 'calor, fogo, metal',
    fundir: 'Resistência a fogo; todo o seu dano de fogo ignora Resistência.',
    efeito: { resistente: ['fire'] },
    dispensar: (nivel) =>
      `Escolha um. Forja: cria uma arma, armadura ou escudo básico à escolha (o anterior some); a arma criada causa fogo em vez de físico. ${danoEmTodos('Inferno', 'fire')(nivel)}`,
  },
  {
    id: 'frost',
    nome: 'Arcano da Geada',
    dominios: 'frio, gelo, silêncio',
    fundir: 'Resistência a gelo e imune a enfurecido; todo o seu dano de gelo ignora Resistência.',
    efeito: { resistente: ['ice'], imuneA: ['enraged'] },
    dispensar: danoEmTodos('Era do Gelo', 'ice'),
  },
  {
    id: 'wheel',
    nome: 'Arcano da Roda',
    dominios: 'destino, tempo, velocidade',
    fundir: 'Imune a lento; +1 na Defesa.',
    efeito: { defense: 1, imuneA: ['slow'] },
    dispensar: () =>
      'Congelar o Tempo: quantas criaturas quiser, entre as que vê, ficam lentas; quem já estava lento faz uma ação a menos no próximo turno.',
  },
  {
    id: 'tower',
    nome: 'Arcano da Torre',
    dominios: 'julgamento, proteção, sacrifício',
    fundir:
      'Ao invocar, escolha ar, fogo, gelo, raio, terra ou trevas: cada aliado na cena (você não) tem Resistência a esse tipo até o Arcano ser dispensado.',
    dispensar: danoEmTodos('Julgamento', 'light'),
  },
  {
    id: 'oak',
    nome: 'Arcano do Carvalho',
    dominios: 'plantas, terra, veneno',
    fundir:
      'Resistência a terra e veneno e imune a envenenado; sempre que recupera PV, recupera 5 a mais.',
    efeito: { resistente: ['earth', 'poison'], imuneA: ['poisoned'] },
    dispensar: (nivel) =>
      `Florescer: quantas criaturas quiser, entre as que vê (você também), se livram de envenenado e recuperam ${curaDoCarvalho(nivel)} PV.`,
  },
  {
    id: 'sky',
    nome: 'Arcano do Céu',
    dominios: 'chuva, névoa, tempestades',
    fundir:
      'Resistência a ar e raio; com uma ação, descobre o clima do dia seguinte num raio de dois dias de viagem (o mestre diz a verdade).',
    efeito: { resistente: ['air', 'bolt'] },
    dispensar: danoEmTodos('Tempestade', 'bolt'),
  },
  {
    id: 'grimoire',
    nome: 'Arcano do Grimório',
    dominios: 'compreensão, conhecimento, revelações',
    fundir:
      'Lê, escreve, fala e entende todos os idiomas; o dado de AST conta como um tamanho maior (até d12).',
    efeito: { insMaior: true },
    dispensar: () =>
      'Oráculo: uma pergunta ao mestre, que responde com a verdade. Volta na manhã seguinte; a mesma pergunta não se repete.',
  },
  {
    id: 'gate',
    nome: 'Arcano do Portão',
    dominios: 'espaço, vazio, viagens',
    fundir: 'Resistência a trevas; +1 na Defesa Mágica.',
    efeito: { magicDefense: 1, resistente: ['dark'] },
    dispensar: (nivel) =>
      `Escolha um. ${danoEmTodos('Oblívio', 'dark')(nivel)} Translocar: você e até cinco criaturas voluntárias vão para um lugar que você já visitou, a até 1 dia de viagem.`,
  },
]

export const arcanoDoCatalogo = (id: string | null | undefined) =>
  id ? ARCANOS.find((a) => a.id === id) : undefined

/** O custo de invocar (p. 179). */
export const CUSTO_DE_INVOCAR = 40

export type ArcanoDaFicha = DadosFu['arcana']['bound'][number]

/** O Arcano vinculado invocado agora (o item da ficha e o do catálogo), ou null. */
export function arcanoInvocado(d: DadosFu) {
  const item = d.arcana.bound.find((a) => a.id === d.arcana.summoned)
  return item ? { item, catalogo: arcanoDoCatalogo(item.catalog) } : null
}

/** O que soma agora pelo Arcano invocado. */
export const efeitoDoArcano = (d: DadosFu): EfeitoDeFundir & { nome?: string } => {
  const a = arcanoInvocado(d)
  return a?.catalogo?.efeito ? { ...a.catalogo.efeito, nome: a.catalogo.nome } : {}
}

/** Os textos do Arcano: os do livro ou os escritos (Arcano do grupo). */
export function textosDoArcano(a: ArcanoDaFicha, nivel: number) {
  const c = arcanoDoCatalogo(a.catalog)
  return c
    ? { nome: c.nome, dominios: c.dominios, fundir: c.fundir, dispensar: c.dispensar(nivel) }
    : {
        nome: a.name.trim() || 'Arcano',
        dominios: a.domains,
        fundir: a.merge,
        dispensar: a.dismiss,
      }
}

export const arcanoParaAFicha = (c: ArcanoDoCatalogo): ArcanoDaFicha => ({
  id: crypto.randomUUID(),
  catalog: c.id,
  name: c.nome,
  domains: '',
  merge: '',
  dismiss: '',
})

export const arcanoLivre = (): ArcanoDaFicha => ({
  id: crypto.randomUUID(),
  catalog: null,
  name: '',
  domains: '',
  merge: '',
  dismiss: '',
})
