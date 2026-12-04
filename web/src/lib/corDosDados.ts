import { create } from 'zustand'
import { gravarJson, lerJson } from './armazenamento'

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

export type EscolhaDaCor = { tipo: 'pronta'; id: string } | { tipo: 'livre'; cor: string }

const HEX = /^#[0-9a-f]{6}$/i

/** "#rrggbb" → [r, g, b] de 0 a 255. */
const canais = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))

/** "#rrggbb" multiplicado por `fator` (abaixo de 1 escurece). */
function escurecer(hex: string, fator: number) {
  return `#${canais(hex)
    .map((c) =>
      Math.round(c * fator)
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

/** Cor livre: o corpo é a cor escolhida; números claros ou escuros, o que contrastar mais. */
export function coresDaCorLivre(cor: string): CoresDoDado {
  const escuro = luminancia(cor) > 0.22
  return {
    background: cor,
    foreground: escuro ? '#1b140c' : '#f6efe2',
    outline: escuro ? '#f6efe2' : '#120d08',
    edge: escurecer(cor, 0.78),
  }
}

/** As cores do dado para uma escolha (escolha inválida ou desconhecida: o dourado). */
export function coresDaEscolha(escolha: EscolhaDaCor): CoresDoDado {
  if (escolha.tipo === 'livre' && HEX.test(escolha.cor)) return coresDaCorLivre(escolha.cor)
  const pronta =
    escolha.tipo === 'pronta' ? CORES_PRONTAS.find((c) => c.id === escolha.id) : undefined
  return pronta ?? CORES_PRONTAS[0]
}

const CHAVE = 'rpguild-cor-dados'
const PADRAO: EscolhaDaCor = { tipo: 'pronta', id: CORES_PRONTAS[0].id }

interface CorDosDados {
  escolha: EscolhaDaCor
  escolher: (escolha: EscolhaDaCor) => void
}

/**
 * A cor dos dados 3D de cada pessoa (a Início, a tela da ficha e o pote da bandeja). Só ela vê:
 * fica no navegador.
 */
export const useCorDosDados = create<CorDosDados>()((set) => ({
  escolha: lerJson<EscolhaDaCor>(CHAVE, PADRAO),
  escolher: (escolha) => {
    gravarJson(CHAVE, escolha)
    set({ escolha })
  },
}))
