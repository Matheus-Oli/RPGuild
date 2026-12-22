import type { EfeitoParaMandar } from '@/lib/api/fichas'
import type { TipoDeDano } from '@/lib/api/rolagens'
import type { DadosFu, Status } from './dados'
import { slTotal } from './motor'
import type { Par } from './testes'

/**
 * As Skills de ação do livro básico com botão próprio (decisão 1B do Matheus): o botão gasta o custo
 * (MP, IP ou Fabula Point), rola o Check quando a Skill pede e mostra o efeito. Quem recebe o efeito
 * (o inimigo, o aliado) aplica na ficha dele; o texto diz o quê. Os textos seguem os resumos das
 * Skills em `classes/`.
 */
export interface AcaoDaSkill {
  /** O id da Skill (o SL vem dela). */
  skill: string
  nome: string
  /** Quando se usa (uma ação, no começo do conflito, num ataque...). */
  quando: string
  /** O custo fixo. */
  custo: { mp?: number; fp?: number }
  /** O custo que a pessoa escolhe: cada passo custa `mp`, até `max(sl)` passos. */
  passos?: { mp: number; max: (sl: number) => number; rotulo: string }
  /** O MP que soma um número digitado (Crossfire: 5 + o resultado do Accuracy Check do outro). */
  digitado?: { rotulo: string }
  /** O Check da Skill: o par, +SL no resultado e se é oposto (o Guard soma +2). */
  teste?: { par: Par; maisSl: boolean; oposto: boolean; contra?: string }
  /** O efeito, com o SL e os passos escolhidos. */
  efeito: (sl: number, passos: number) => string
  /**
   * Efeitos automáticos (passo D): o que vai para a ficha de quem recebe, com a escolha (condição,
   * atributo) quando a Skill pede uma.
   */
  alvo?: {
    quem: 'aliado' | 'inimigo'
    escolha?: { rotulo: string; opcoes: { valor: string; rotulo: string }[] }
    efeito: (sl: number, escolha: string) => Partial<Omit<EfeitoParaMandar, 'from' | 'label'>>
  }
}

const ATRIBUTOS_DA_ESCOLHA = [
  { valor: 'dex', rotulo: 'DES' },
  { valor: 'ins', rotulo: 'AST' },
  { valor: 'mig', rotulo: 'VIG' },
  { valor: 'wlp', rotulo: 'VON' },
]

export const ACOES_DAS_SKILLS: AcaoDaSkill[] = [
  {
    skill: 'provoke',
    nome: 'Provocar',
    quando: 'Ação',
    custo: { mp: 5 },
    teste: { par: ['mig', 'wlp'], maisSl: true, oposto: true },
    efeito: () =>
      'Se vencer o teste oposto, a criatura fica enfurecida e precisa mirar você nos ataques e feitiços enquanto durar.',
    alvo: {
      quem: 'inimigo',
      efeito: () => ({
        statuses: ['enraged'],
        temporary: { kind: 'mustTarget', attribute: null, value: 0, until: 'manual' },
      }),
    },
  },
  {
    skill: 'condemn',
    nome: 'Condenar',
    quando: 'Ação',
    custo: { mp: 5 },
    teste: { par: ['ins', 'wlp'], maisSl: true, oposto: true },
    efeito: (sl) =>
      `Se vencer o teste oposto, o inimigo perde ${sl * 10} PM, fica abalado ou atordoado (você escolhe) e toda fonte causa +${sl} de dano nele até o seu próximo turno.`,
    alvo: {
      quem: 'inimigo',
      escolha: {
        rotulo: 'Condição',
        opcoes: [
          { valor: 'shaken', rotulo: 'Abalado' },
          { valor: 'dazed', rotulo: 'Atordoado' },
        ],
      },
      efeito: (sl, escolha) => ({
        mp: -sl * 10,
        statuses: [escolha || 'shaken'],
        temporary: { kind: 'damageTaken', attribute: null, value: sl, until: 'turn' },
      }),
    },
  },
  {
    skill: 'encourage',
    nome: 'Encorajar',
    quando: 'Ação',
    custo: { mp: 5 },
    efeito: (sl) =>
      `Um aliado que entende você recupera ${sl * 5} PV e escolhe um atributo, que sobe um tamanho de dado até o começo do seu próximo turno (até d12).`,
    alvo: {
      quem: 'aliado',
      escolha: { rotulo: 'Atributo', opcoes: ATRIBUTOS_DA_ESCOLHA },
      efeito: (sl, escolha) => ({
        hp: sl * 5,
        temporary: { kind: 'sizeUp', attribute: escolha || 'mig', value: 0, until: 'turn' },
      }),
    },
  },
  {
    skill: 'persuasive',
    nome: 'Persuasivo',
    quando: 'Ao passar num teste que mexe num relógio (charme, diplomacia, mentira ou intimidação)',
    custo: {},
    passos: { mp: 20, max: (sl) => sl, rotulo: 'Seções a mais (20 PM cada)' },
    efeito: (_sl, n) => `O relógio mexe ${n} ${n === 1 ? 'seção' : 'seções'} a mais.`,
  },
  {
    skill: 'unexpected-ally',
    nome: 'Aliado Inesperado',
    quando: 'Ação',
    custo: { fp: 1 },
    efeito: () =>
      'Uma criatura não hostil que entende você passa a ajudar, se tratada com respeito e com pedidos razoáveis.',
  },
  {
    skill: 'stolen-time',
    nome: 'Tempo Roubado',
    quando: 'Ação, no conflito',
    custo: {},
    passos: { mp: 5, max: (sl) => sl, rotulo: 'Opções diferentes (5 PM cada)' },
    efeito: (sl, n) =>
      `Escolha ${n} ${n === 1 ? 'opção diferente' : 'opções diferentes'}: deixar alguém lento; tirar o lento de alguém; dar uma ação Equipamento grátis; um inimigo lento perde ${10 + sl * 5} PV; ou um aliado que ainda não agiu joga logo depois de você.`,
  },
  {
    skill: 'quick-assessment',
    nome: 'Análise Rápida',
    quando: 'No começo do conflito',
    custo: {},
    passos: { mp: 5, max: (sl) => sl, rotulo: 'Revelações (5 PM cada)' },
    efeito: (_sl, n) =>
      `O mestre revela ${n} ${n === 1 ? 'coisa' : 'coisas'}: um Traço de uma criatura que você vê ou a afinidade dela a um tipo de dano que você escolher.`,
  },
  {
    skill: 'high-speed',
    nome: 'Alta Velocidade',
    quando: 'No começo do conflito, antes da primeira rodada',
    custo: { mp: 10 },
    efeito: (sl) =>
      `Faça um ataque livre, ou Impedimento, ou Objetivo, com +${sl} nos testes dessa opção (use o modificador situacional).`,
  },
  {
    skill: 'soul-steal',
    nome: 'Roubo de Alma',
    quando: 'Ação, no conflito',
    custo: {},
    teste: {
      par: ['dex', 'wlp'],
      maisSl: true,
      oposto: false,
      contra: 'a Defesa Mágica do inimigo',
    },
    efeito: (sl) =>
      `Se passar da Defesa Mágica: soldado, recupera ${sl} PI; elite ou campeão, ganha o tesouro da alma dele (item de até nível × 30 zênites, ou × 50 se for vilão). Uma vez por criatura.`,
  },
  {
    skill: 'see-you-later',
    nome: 'Vejo Você Mais Tarde',
    quando: 'Ação',
    custo: { fp: 1 },
    efeito: () =>
      'Você some da cena e reaparece quando quiser numa outra cena em que haja outro PJ.',
  },
  {
    skill: 'barrage',
    nome: 'Barragem',
    quando: 'Num ataque à distância',
    custo: { mp: 10 },
    efeito: () => 'O ataque ganha multi (2), ou +1 no multi que já tem (até multi 3).',
  },
  {
    skill: 'crossfire',
    nome: 'Fogo Cruzado',
    quando: 'Quando alguém que você vê faz um ataque à distância (com arma à distância equipada)',
    custo: { mp: 5 },
    digitado: { rotulo: 'Resultado do teste de Precisão dele' },
    efeito: () => 'O ataque erra todos os alvos. Não vale contra sucesso crítico.',
  },
  {
    skill: 'bladestorm',
    nome: 'Chuva de Lâminas',
    quando: 'Num ataque corpo a corpo',
    custo: { mp: 10 },
    efeito: () => 'O ataque ganha multi (2), ou +1 no multi que já tem (até multi 3).',
  },
]

/** As Skills de ação que a ficha tem (SL > 0). */
export const acoesDaFicha = (d: DadosFu) => ACOES_DAS_SKILLS.filter((a) => slTotal(d, a.skill) > 0)

// ---------------------------------------------------------------- Gadgets: Alchemy (p. 208–209)

/** As misturas: o custo em IP e quantos d20 rola (básica, avançada, superior). */
export const MISTURAS = [
  { nome: 'Básica', ip: 3, dados: 2 },
  { nome: 'Avançada', ip: 4, dados: 3 },
  { nome: 'Superior', ip: 5, dados: 4 },
] as const

export type AlvoDaMistura = 'um' | 'inimigo' | 'todos' | 'inimigos'

/** A tabela de alvo da mistura (p. 208). */
export function alvoDaMistura(n: number): { alvo: AlvoDaMistura; texto: string } {
  if (n <= 6) return { alvo: 'um', texto: 'você ou um aliado que você vê na cena' }
  if (n <= 11) return { alvo: 'inimigo', texto: 'um inimigo que você vê na cena' }
  if (n <= 16) return { alvo: 'todos', texto: 'você e todos os aliados na cena' }
  return { alvo: 'inimigos', texto: 'todos os inimigos na cena' }
}

/** O efeito da mistura, para aplicar na ficha (quando cai em você). */
export type EfeitoDaMistura =
  | { tipo: 'dano'; dano: TipoDeDano }
  | { tipo: 'cura'; hp: number; mp: number }
  | { tipo: 'status'; status: Status[] }
  | { tipo: 'limpa' }
  | { tipo: 'texto' }

export interface LinhaDaMistura {
  /** O d20 (null = "Qualquer", sempre disponível). */
  dado: string
  texto: string
  efeito: EfeitoDaMistura
}

/** O dano das misturas pelo nível de quem prepara: 20, 30 no nível 20 e 40 no nível 40. */
export const danoDaMistura = (nivel: number) => (nivel >= 40 ? 40 : nivel >= 20 ? 30 : 20)

const dano = (t: TipoDeDano): EfeitoDaMistura => ({ tipo: 'dano', dano: t })

/** A tabela de efeito (p. 209), pela ordem do livro. */
export const EFEITOS_DA_MISTURA: (LinhaDaMistura & { de: number; ate: number })[] = [
  { dado: 'Qualquer', de: 0, ate: 0, texto: 'sofre dano de veneno', efeito: dano('poison') },
  {
    dado: 'Qualquer',
    de: 0,
    ate: 0,
    texto: 'recupera 30 PV',
    efeito: { tipo: 'cura', hp: 30, mp: 0 },
  },
  {
    dado: '1',
    de: 1,
    ate: 1,
    texto: 'DES e VIG contam um tamanho maior (até d12) até o fim do próximo turno dela',
    efeito: { tipo: 'texto' },
  },
  {
    dado: '2',
    de: 2,
    ate: 2,
    texto: 'AST e VON contam um tamanho maior (até d12) até o fim do próximo turno dela',
    efeito: { tipo: 'texto' },
  },
  { dado: '3', de: 3, ate: 3, texto: 'sofre dano de ar', efeito: dano('air') },
  { dado: '4', de: 4, ate: 4, texto: 'sofre dano de raio', efeito: dano('bolt') },
  { dado: '5', de: 5, ate: 5, texto: 'sofre dano de trevas', efeito: dano('dark') },
  { dado: '6', de: 6, ate: 6, texto: 'sofre dano de terra', efeito: dano('earth') },
  { dado: '7', de: 7, ate: 7, texto: 'sofre dano de fogo', efeito: dano('fire') },
  { dado: '8', de: 8, ate: 8, texto: 'sofre dano de gelo', efeito: dano('ice') },
  {
    dado: '9',
    de: 9,
    ate: 9,
    texto: 'fica Resistente a ar e fogo até o fim da cena',
    efeito: { tipo: 'texto' },
  },
  {
    dado: '10',
    de: 10,
    ate: 10,
    texto: 'fica Resistente a gelo e raio até o fim da cena',
    efeito: { tipo: 'texto' },
  },
  {
    dado: '11',
    de: 11,
    ate: 11,
    texto: 'fica Resistente a terra e trevas até o fim da cena',
    efeito: { tipo: 'texto' },
  },
  {
    dado: '12',
    de: 12,
    ate: 12,
    texto: 'fica enfurecido',
    efeito: { tipo: 'status', status: ['enraged'] },
  },
  {
    dado: '13',
    de: 13,
    ate: 13,
    texto: 'fica envenenado',
    efeito: { tipo: 'status', status: ['poisoned'] },
  },
  {
    dado: '14',
    de: 14,
    ate: 14,
    texto: 'fica abalado, atordoado, lento e fraco',
    efeito: { tipo: 'status', status: ['shaken', 'dazed', 'slow', 'weak'] },
  },
  {
    dado: '15',
    de: 15,
    ate: 15,
    texto: 'se livra de todas as condições',
    efeito: { tipo: 'limpa' },
  },
  {
    dado: '16-17',
    de: 16,
    ate: 17,
    texto: 'recupera 50 PV e 50 PM',
    efeito: { tipo: 'cura', hp: 50, mp: 50 },
  },
  {
    dado: '18',
    de: 18,
    ate: 18,
    texto: 'recupera 100 PV',
    efeito: { tipo: 'cura', hp: 100, mp: 0 },
  },
  {
    dado: '19',
    de: 19,
    ate: 19,
    texto: 'recupera 100 PM',
    efeito: { tipo: 'cura', hp: 0, mp: 100 },
  },
  {
    dado: '20',
    de: 20,
    ate: 20,
    texto: 'recupera 100 PV e 100 PM',
    efeito: { tipo: 'cura', hp: 100, mp: 100 },
  },
]

/** A linha do efeito de um d20 rolado. */
export const efeitoDoD20 = (n: number) =>
  EFEITOS_DA_MISTURA.find((e) => e.de > 0 && n >= e.de && n <= e.ate) ?? null

/** Os dois efeitos "Qualquer", sempre disponíveis. */
export const EFEITOS_QUAISQUER = EFEITOS_DA_MISTURA.filter((e) => e.de === 0)

/**
 * O texto do efeito com os números (dano pelo nível; Secret Formula soma +SL ao dano e SL × 5 às
 * recuperações).
 */
export function textoDoEfeito(d: DadosFu, e: LinhaDaMistura) {
  const sl = slTotal(d, 'secret-formula')
  if (e.efeito.tipo === 'dano') return `${e.texto}: ${danoDaMistura(d.level) + sl}`
  if (e.efeito.tipo === 'cura') {
    const { hp, mp } = numerosDaCura(d, e.efeito)
    return [hp ? `recupera ${hp} PV` : '', mp ? `${hp ? 'e ' : 'recupera '}${mp} PM` : '']
      .filter(Boolean)
      .join(' ')
  }
  return e.texto
}

/** A cura da mistura com a Secret Formula (+SL × 5 no que recupera). */
export function numerosDaCura(d: DadosFu, e: { hp: number; mp: number }) {
  const extra = slTotal(d, 'secret-formula') * 5
  return { hp: e.hp ? e.hp + extra : 0, mp: e.mp ? e.mp + extra : 0 }
}

// ---------------------------------------------------------------- Gadgets: Infusions (p. 210)

export interface Infusao {
  id: string
  nome: string
  /** 1 básica, 2 avançada, 3 superior. */
  degrau: 1 | 2 | 3
  /** O tipo que o dano vira (+5 de dano); null no Vampiro (sem dano a mais). */
  tipo: TipoDeDano | null
  nota?: string
}

export const INFUSOES: Infusao[] = [
  { id: 'cryo', nome: 'Crio', degrau: 1, tipo: 'ice' },
  { id: 'pyro', nome: 'Piro', degrau: 1, tipo: 'fire' },
  { id: 'volt', nome: 'Volt', degrau: 1, tipo: 'bolt' },
  { id: 'cyclone', nome: 'Ciclone', degrau: 2, tipo: 'air' },
  { id: 'exorcism', nome: 'Exorcismo', degrau: 2, tipo: 'light' },
  { id: 'seismic', nome: 'Sísmico', degrau: 2, tipo: 'earth' },
  { id: 'shadow', nome: 'Sombra', degrau: 2, tipo: 'dark' },
  {
    id: 'vampire',
    nome: 'Vampiro',
    degrau: 3,
    tipo: null,
    nota: 'Só com um alvo: você recupera PV ou PM igual à metade do PV que o alvo perdeu.',
  },
  {
    id: 'venom',
    nome: 'Peçonha',
    degrau: 3,
    tipo: 'poison',
    nota: 'Cada criatura atingida fica envenenada.',
  },
]

/** O custo de uma infusão, pago ao atingir. */
export const IP_DA_INFUSAO = 2

/** O dano a mais das infusões que trocam o tipo. */
export const DANO_DA_INFUSAO = 5

// ---------------------------------------------------------------- Gadgets: Magitech (p. 210–211)

/** Sobreposição Tecnomágica: ação e 10 MP. */
export const MP_DA_SOBREPOSICAO = 10

/** Magicanhão e Magisferas: 2 IP na ação Inventory. */
export const IP_DO_MAGICANHAO = 2
export const IP_DA_MAGISFERA = 2

/** O nome do Magicanhão na mochila (um novo destrói o anterior). */
export const NOME_DO_MAGICANHAO = 'Magicanhão'

/** Os tipos de dano que o Magicanhão pode causar. */
export const TIPOS_DO_MAGICANHAO: TipoDeDano[] = ['air', 'physical', 'fire', 'ice', 'bolt', 'earth']

/** Quantas magisferas: 3, mais uma no nível 20 e outra no 40. */
export const quantasMagisferas = (nivel: number) =>
  3 + (nivel >= 20 ? 1 : 0) + (nivel >= 40 ? 1 : 0)
