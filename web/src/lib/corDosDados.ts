import { useCallback, useEffect, useMemo } from 'react'
import { useUsuario } from './api/me'
import { usePreferencias, useSalvarPreferencias } from './api/preferencias'
import { lerJson } from './armazenamento'

/** As cores de um dado na dice-box-threejs. */
export interface CoresDoDado {
  /** Corpo do dado. */
  background: string
  /** Números. */
  foreground: string
  /** Contorno dos números. */
  outline: string
  /** Arestas. */
  edge: string
  /** Desenho por cima do corpo (sem ela, a Lisa). */
  textura?: TexturaDoDado
  /** Como o dado reflete ou deixa passar a luz (sem ele, o plástico). */
  material?: MaterialDoDado
  /** A letra dos números (sem ela, a da biblioteca). */
  fonte?: FonteDoDado
  /** O som da batida. */
  som?: SomDoDado
}

/**
 * As texturas, na ordem da tela. O id vai no `diceColor`: não renomear nem tirar um que já foi para
 * a produção. O arquivo de cada uma fica em `ARQUIVOS_DAS_TEXTURAS` (`acabamentoDoDado.ts`).
 */
export const TEXTURAS = [
  { id: 'lisa', nome: 'Lisa' },
  { id: 'marble', nome: 'Mármore' },
  { id: 'wood', nome: 'Madeira' },
  { id: 'ice', nome: 'Gelo' },
  { id: 'water', nome: 'Água' },
  { id: 'stainedglass', nome: 'Vitral' },
  { id: 'lizard', nome: 'Escamas' },
  { id: 'tiger', nome: 'Tigre' },
  { id: 'glitter-rpguild', nome: 'Glitter' },
  { id: 'glitter', nome: 'Glitter escuro' },
  { id: 'glitter-alpha', nome: 'Glitter claro' },
  { id: 'stars', nome: 'Estrelas' },
  { id: 'astral', nome: 'Astral' },
  { id: 'clouds', nome: 'Nuvens' },
  { id: 'mist', nome: 'Névoa' },
  { id: 'fire', nome: 'Fogo' },
  { id: 'paper', nome: 'Papel' },
  { id: 'speckles', nome: 'Pintas' },
  { id: 'metal', nome: 'Aço' },
  { id: 'leopard', nome: 'Leopardo' },
  { id: 'cheetah', nome: 'Guepardo' },
  { id: 'dragon', nome: 'Dragão' },
  { id: 'feather', nome: 'Penas' },
  { id: 'skulls', nome: 'Caveiras' },
] as const

export type TexturaDoDado = (typeof TEXTURAS)[number]['id']

/** Os materiais, na ordem da tela (o id também vai no `diceColor`). */
export const MATERIAIS = [
  { id: 'plastico', nome: 'Plástico' },
  { id: 'madeira', nome: 'Madeira' },
  { id: 'metal', nome: 'Metal' },
  { id: 'translucido', nome: 'Translúcido' },
  { id: 'neon', nome: 'Neon' },
  { id: 'perolado', nome: 'Perolado' },
  { id: 'fosco', nome: 'Fosco' },
  { id: 'porcelana', nome: 'Porcelana' },
  { id: 'vidro', nome: 'Vidro' },
  { id: 'pedra', nome: 'Pedra' },
  { id: 'osso', nome: 'Osso' },
  { id: 'escovado', nome: 'Escovado' },
  { id: 'holografico', nome: 'Holográfico' },
  { id: 'brasa', nome: 'Brasa' },
] as const

export type MaterialDoDado = (typeof MATERIAIS)[number]['id']

/**
 * As fontes dos números, na ordem da tela. O id também vai no `diceColor` (até 10 letras, o limite da
 * API) e é o nome do arquivo em `public/dados/fontes/`; a "original" é a da biblioteca.
 */
export const FONTES = [
  { id: 'original', nome: 'Original' },
  { id: 'cinzel', nome: 'Cinzel' },
  { id: 'almendra', nome: 'Almendra' },
  { id: 'germania', nome: 'Germania' },
  { id: 'rocker', nome: 'Rocker' },
  { id: 'caesar', nome: 'Caesar' },
  { id: 'rye', nome: 'Rye' },
  { id: 'abril', nome: 'Abril' },
  { id: 'berkshire', nome: 'Berkshire' },
  { id: 'playfair', nome: 'Playfair' },
  { id: 'bodoni', nome: 'Bodoni' },
  { id: 'cormorant', nome: 'Cormorant' },
  { id: 'gloock', nome: 'Gloock' },
  { id: 'standard', nome: 'Standard' },
  { id: 'caslon', nome: 'Caslon' },
  { id: 'pacifico', nome: 'Pacifico' },
  { id: 'oxanium', nome: 'Oxanium' },
  { id: 'wallpoet', nome: 'Wallpoet' },
  { id: 'blackops', nome: 'Black Ops' },
  { id: 'pixel', nome: 'Pixel' },
] as const

export type FonteDoDado = (typeof FONTES)[number]['id']

/** Os sons, na ordem da tela. O id vai no `diceColor` (até 10 letras, como o das fontes). */
export const SONS = [
  { id: 'plastico', nome: 'Plástico' },
  { id: 'madeira', nome: 'Madeira' },
  { id: 'metal', nome: 'Metal' },
  { id: 'cristal', nome: 'Cristal' },
  { id: 'neon', nome: 'Neon' },
  { id: 'perola', nome: 'Pérola' },
  { id: 'borracha', nome: 'Borracha' },
  { id: 'porcelana', nome: 'Porcelana' },
  { id: 'vidro', nome: 'Vidro' },
  { id: 'pedra', nome: 'Pedra' },
  { id: 'osso', nome: 'Osso' },
  { id: 'escovado', nome: 'Metal pesado' },
  { id: 'magia', nome: 'Magia' },
  { id: 'brasa', nome: 'Brasa' },
  // só som: nenhum material mia
  { id: 'miado', nome: 'Miado' },
] as const

export type SomDoDado = (typeof SONS)[number]['id']

export const SOM_DO_MATERIAL: Record<MaterialDoDado, SomDoDado> = {
  plastico: 'plastico',
  madeira: 'madeira',
  metal: 'metal',
  translucido: 'cristal',
  neon: 'neon',
  perolado: 'perola',
  fosco: 'borracha',
  porcelana: 'porcelana',
  vidro: 'vidro',
  pedra: 'pedra',
  osso: 'osso',
  escovado: 'escovado',
  holografico: 'magia',
  brasa: 'brasa',
}

export interface CorPronta extends CoresDoDado {
  id: string
  nome: string
}

/** Os conjuntos prontos, sempre legíveis. O primeiro (dourado, como o logo) é o padrão. */
export const CORES_PRONTAS: CorPronta[] = [
  {
    id: 'dourado',
    nome: 'Dourado',
    background: '#d6a046',
    foreground: '#3a1d06',
    outline: '#f3e2b8',
    edge: '#b8842f',
  },
  {
    id: 'marfim',
    nome: 'Marfim',
    background: '#efe6d2',
    foreground: '#2a2117',
    outline: '#ffffff',
    edge: '#c9bb9c',
  },
  {
    id: 'vinho',
    nome: 'Vinho',
    background: '#7a1212',
    foreground: '#f3e2b8',
    outline: '#3a0606',
    edge: '#5a0c0c',
  },
  {
    id: 'safira',
    nome: 'Safira',
    background: '#1c3a69',
    foreground: '#f0f4fb',
    outline: '#0b1a33',
    edge: '#132a4e',
  },
  {
    id: 'esmeralda',
    nome: 'Esmeralda',
    background: '#2f6a40',
    foreground: '#f1f7ea',
    outline: '#123019',
    edge: '#21502f',
  },
  {
    id: 'ametista',
    nome: 'Ametista',
    background: '#5b3a82',
    foreground: '#f6eefc',
    outline: '#28173d',
    edge: '#462c66',
  },
  {
    id: 'prata',
    nome: 'Prata',
    background: '#b8bcc2',
    foreground: '#1b1d21',
    outline: '#f4f5f7',
    edge: '#8d9299',
  },
  {
    id: 'obsidiana',
    nome: 'Obsidiana',
    background: '#1d1b1f',
    foreground: '#e0c48f',
    outline: '#000000',
    edge: '#353038',
  },
]

/** Um dado montado pela pessoa. */
export interface DadoLivre {
  tipo: 'livre'
  /** A cor do dado (no Neon, a cor que acende). */
  cor: string
  numeros: string
  textura: TexturaDoDado
  material: MaterialDoDado
  fonte: FonteDoDado
  /** Sem ele, o som do material. */
  som?: SomDoDado
}

export type EscolhaDaCor = { tipo: 'pronta'; id: string } | DadoLivre

const HEX = /^#[0-9a-f]{6}$/i

/** "#rrggbb" → [r, g, b] de 0 a 255. */
const canais = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))

/** "#rrggbb" a caminho de `outra`: 0 é a própria, 1 é a outra. */
export function misturar(hex: string, outra: string, quanto: number) {
  const destino = canais(outra)
  return `#${canais(hex)
    .map((c, i) =>
      Math.round(c + (destino[i] - c) * quanto)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

/** Luminância relativa (WCAG), de 0 (preto) a 1 (branco). */
function luminancia(hex: string) {
  const [r, g, b] = canais(hex).map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const NUMERO_CLARO = '#f6efe2'
const NUMERO_ESCURO = '#1b140c'

/** Números claros ou escuros, o que contrastar mais com o dado. */
export const numerosQueContrastam = (cor: string) =>
  luminancia(cor) > 0.22 ? NUMERO_ESCURO : NUMERO_CLARO

/** O corpo de todo dado Neon: a cor escolhida fica nos números e nas arestas. */
const CORPO_DO_NEON = '#17141c'

/** Dado da pessoa: o contorno é o oposto dos números, então eles se leem em qualquer cor. */
export function coresDoDadoLivre({
  cor,
  numeros,
  textura,
  material,
  fonte,
  som = SOM_DO_MATERIAL[material],
}: Omit<DadoLivre, 'tipo'>): CoresDoDado {
  if (material === 'neon') {
    return {
      background: CORPO_DO_NEON,
      foreground: cor,
      outline: CORPO_DO_NEON,
      edge: cor,
      textura,
      material,
      fonte,
      som,
    }
  }
  return {
    background: cor,
    foreground: numeros,
    outline: luminancia(numeros) > 0.22 ? '#120d08' : NUMERO_CLARO,
    edge: misturar(cor, '#000000', 0.22),
    textura,
    material,
    fonte,
    som,
  }
}

/** As cores do dado para uma escolha (id desconhecido: o dourado). */
export function coresDaEscolha(escolha: EscolhaDaCor): CoresDoDado {
  if (escolha.tipo === 'livre') return coresDoDadoLivre(escolha)
  return CORES_PRONTAS.find((c) => c.id === escolha.id) ?? CORES_PRONTAS[0]
}

/** A cor que representa o dado fora dele (a borda do alfinete no mapa). */
export function corPrincipal(texto: string) {
  const escolha = escolhaDoTexto(texto)
  return escolha.tipo === 'livre' ? escolha.cor : coresDaEscolha(escolha).background
}

/**
 * O texto que a API guarda (`diceColor`) → a escolha: o id de um dado pronto, `#rrggbb` (só a cor,
 * de antes da personalização) ou `#dado/#números/textura/material`, com `/fonte` e `/som` no fim se não forem os de sempre. O que não dá
 * para entender vira o padrão; textura, material, fonte ou som desconhecidos (de uma versão mais nova do site), o mais simples.
 */
export function escolhaDoTexto(texto: string | null | undefined): EscolhaDaCor {
  if (!texto) return PADRAO
  if (CORES_PRONTAS.some((c) => c.id === texto)) return { tipo: 'pronta', id: texto }
  const [cor, numeros, textura, material, fonte, som] = texto.split('/')
  if (!HEX.test(cor)) return PADRAO
  return {
    tipo: 'livre',
    cor: cor.toLowerCase(),
    numeros: numeros && HEX.test(numeros) ? numeros.toLowerCase() : numerosQueContrastam(cor),
    textura: TEXTURAS.find((t) => t.id === textura)?.id ?? 'lisa',
    material: MATERIAIS.find((m) => m.id === material)?.id ?? 'plastico',
    fonte: FONTES.find((f) => f.id === fonte)?.id ?? 'original',
    som: SONS.find((s) => s.id === som)?.id,
  }
}

/** A escolha → o texto da API. */
export const textoDaEscolha = (escolha: EscolhaDaCor) =>
  escolha.tipo === 'pronta'
    ? escolha.id
    : [
        escolha.cor,
        escolha.numeros,
        escolha.textura,
        escolha.material,
        // só o que mudou: assim o texto dos dados já guardados continua o mesmo
        ...(escolha.som
          ? [escolha.fonte, escolha.som]
          : escolha.fonte === 'original'
            ? []
            : [escolha.fonte]),
      ]
        .join('/')
        .toLowerCase()

/** As cores do dado para o `diceColor` de uma rolagem ou das preferências. */
export const coresDoTexto = (texto: string | null | undefined) =>
  coresDaEscolha(escolhaDoTexto(texto))

/** O nome do dado para mostrar: o da cor pronta ou "Personalizado". */
export function nomeDoDado(escolha: EscolhaDaCor) {
  if (escolha.tipo === 'livre') return 'Personalizado'
  return (CORES_PRONTAS.find((c) => c.id === escolha.id) ?? CORES_PRONTAS[0]).nome
}

/** O nome curto de um dado guardado: a textura ou, na Lisa, o material. */
export const nomeDoSalvo = ({ textura, material }: DadoLivre) =>
  textura === 'lisa'
    ? MATERIAIS.find((m) => m.id === material)?.nome
    : TEXTURAS.find((t) => t.id === textura)?.nome

const PADRAO: EscolhaDaCor = { tipo: 'pronta', id: CORES_PRONTAS[0].id }

/** A chave onde a escolha ficava, quando era só do navegador (migrada para o back). */
const CHAVE_ANTIGA = 'rpguild-cor-dados'

/**
 * O dado 3D de cada pessoa (a Início, a tela da ficha e o pote da bandeja), guardado na conta
 * (`PUT /api/me/preferences`). Sem sessão ou enquanto carrega, vale o padrão. `salvos` são os dados
 * que ela personalizou: ficam na conta mesmo que ela use um pronto.
 */
export function useCorDosDados() {
  const { diceColor, trayColor, savedDice } = usePreferencias()
  const { mutate } = useSalvarPreferencias()
  const escolha = useMemo(() => escolhaDoTexto(diceColor), [diceColor])
  const salvos = useMemo(() => savedDice.map(escolhaDoTexto).filter(ehLivre), [savedDice])
  const escolher = useCallback(
    (nova: EscolhaDaCor) => mutate({ diceColor: textoDaEscolha(nova), trayColor }),
    [mutate, trayColor],
  )
  /** Usa o dado e o guarda na lista: no fim, ou no lugar do que foi editado. */
  const guardar = useCallback(
    (dado: DadoLivre, noLugarDe?: DadoLivre) => {
      const texto = textoDaEscolha(dado)
      const antigo = noLugarDe && textoDaEscolha(noLugarDe)
      const lista = salvos.map(textoDaEscolha)
      const nova =
        antigo && lista.includes(antigo)
          ? lista.map((d) => (d === antigo ? texto : d))
          : [...lista, texto]
      mutate({ diceColor: texto, trayColor, savedDice: [...new Set(nova)] })
    },
    [mutate, trayColor, salvos],
  )
  /** Tira o dado da lista; quem o estava usando passa para o `voltarPara` (sem ele, o padrão). */
  const excluir = useCallback(
    (dado: DadoLivre, voltarPara?: string) => {
      const texto = textoDaEscolha(dado)
      mutate({
        diceColor: textoDaEscolha(escolha) === texto ? (voltarPara ?? null) : diceColor,
        trayColor,
        savedDice: salvos.map(textoDaEscolha).filter((d) => d !== texto),
      })
    },
    [mutate, trayColor, salvos, escolha, diceColor],
  )
  /** De onde a pessoa começa um dado novo: o que ela está usando, com as cores dele. */
  const modelo = useMemo((): DadoLivre => {
    if (ehLivre(escolha)) return escolha
    const { background, foreground } = coresDaEscolha(escolha)
    return {
      tipo: 'livre',
      cor: background,
      numeros: foreground,
      textura: 'lisa',
      material: 'plastico',
      fonte: 'original',
    }
  }, [escolha])
  return { escolha, escolher, salvos, guardar, excluir, modelo }
}

const ehLivre = (escolha: EscolhaDaCor): escolha is DadoLivre => escolha.tipo === 'livre'

/** Já tentou migrar nesta aba (a migração é uma vez só). */
let migracaoTentada = false

/**
 * Migração silenciosa: se o servidor não tem cor do dado e o navegador guarda uma escolha antiga,
 * manda para a conta e limpa a chave local. Quem não tinha escolha não vê nada. Montado uma vez, no
 * layout do site.
 */
export function useMigrarCorDoNavegador() {
  const { usuario } = useUsuario()
  const { mutate } = useSalvarPreferencias()
  useEffect(() => {
    if (!usuario || migracaoTentada) return
    migracaoTentada = true
    const antiga = lerJson<EscolhaDaCor | null>(CHAVE_ANTIGA, null)
    if (!antiga) return
    const { diceColor, trayColor } = usuario.preferences
    const texto = textoDaEscolha(escolhaDoTexto(antiga.tipo === 'livre' ? antiga.cor : antiga.id))
    // Já tem cor no servidor, ou a antiga era o padrão: só limpa a chave local.
    if (diceColor !== null || texto === CORES_PRONTAS[0].id) {
      removerChaveAntiga()
      return
    }
    mutate({ diceColor: texto, trayColor }, { onSuccess: removerChaveAntiga })
  }, [usuario, mutate])
}

function removerChaveAntiga() {
  try {
    window.localStorage.removeItem(CHAVE_ANTIGA)
  } catch {
    // sem armazenamento: nada a limpar
  }
}
