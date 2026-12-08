import type { LucideIcon } from 'lucide-react'
import type { ComponentType } from 'react'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import type { Rolagem } from '@/lib/api/rolagens'
import type { Remendo } from '../remendo'

/** Posição de um card na grade de 12 colunas do PC (formato do react-grid-layout). */
export interface PosicaoDoCard {
  i: string
  x: number
  y: number
  w: number
  h: number
}

/** Um card da ficha. A página só monta a moldura; o conteúdo é do sistema. */
export interface DefinicaoDeCard {
  id: string
  titulo: string
  /** Texto do "i" ao lado do título, para quem nunca jogou. */
  dica: string
  icone: LucideIcon
  Componente: ComponentType
  /** Algo pequeno no cabeçalho, antes do botão de recolher (ex.: a carga do inventário). */
  NoCabecalho?: ComponentType
  /** Tamanho mínimo na grade do PC, em colunas e linhas. */
  minimo: { w: number; h: number }
  recolhivel: boolean
  /** O `data-tour` do card, para o passo do tour que o destaca (só na grade do PC). */
  tour?: string
}

/** Aba do celular: cada uma mostra os seus cards numa coluna. */
export interface AbaDoCelular {
  id: string
  rotulo: string
  cards: string[]
}

/** Campos do "Editar personagem" além do nome, num rascunho que só vale ao salvar. */
export interface PropsDoEditarPersonagem<D> {
  /** O rascunho (dados da ficha com as mudanças ainda não salvas). */
  dados: D
  /** Os dados de antes de abrir o modal. */
  original: D
  /** Está criando a ficha (o "Nova ficha"), não editando. */
  criando?: boolean
  aoMudar: (remendo: Remendo<D>) => void
}

/** O assistente de criação de ficha do sistema (passo a passo com as escolhas do livro). */
export interface PropsDoAssistente {
  campanha: DetalheDaCampanha
  /** Quem cria é o mestre (a ficha é um NPC). */
  mestre: boolean
  /** Pede para fechar (com o aviso, se já houver algo escolhido). */
  aoFechar: () => void
  /** A ficha foi criada: fecha sem aviso. */
  aoCriar: () => void
  /** Já há algo escolhido (para avisar antes de sair: o assistente fica só na memória). */
  aoMudarAndamento: (emAndamento: boolean) => void
  /** Troca para o formulário simples ("ficha livre", sem o livro). */
  aoFichaLivre: () => void
}

/** O que um teste é, na API (`check.type` dos quatro primeiros) e na bandeja ("Da ficha"). */
export type CategoriaDoTeste =
  'skill' | 'ability' | 'saving_throw' | 'initiative' | 'attack' | 'damage' | 'spell' | 'other'

/** As categorias que a API aceita no `check` da rolagem e no pedido de teste do mestre. */
export const CATEGORIAS_COM_CHECK: CategoriaDoTeste[] = [
  'skill',
  'ability',
  'saving_throw',
  'initiative',
]

/** O `check` da API (só perícia, atributo, salvaguarda e iniciativa), ou null. */
export const checkDoTeste = (teste: Pick<TesteDaFicha, 'categoria' | 'key'>) =>
  CATEGORIAS_COM_CHECK.includes(teste.categoria) ? { type: teste.categoria, key: teste.key } : null

/** Algo que a ficha rola (um clique num número, a bandeja ou o pedido de teste do mestre). */
export interface TesteDaFicha {
  categoria: CategoriaDoTeste
  /** Chave do `data` (inglês) em perícias, atributos e salvaguardas; o id do item nos outros. */
  key: string
  /** O que aparece no histórico e no alerta ("Furtividade", "Ataque · Espada longa"). */
  label: string
  formula: string
  /** Tem exatamente um 1d20 sem modificadores: aceita vantagem e desvantagem. */
  usaD20: boolean
  /** De onde vem cada vantagem e desvantagem (condição, ativação, item): `modo.ts` as combina. */
  vantagens?: string[]
  desvantagens?: string[]
  /** Falha automática (Paralisado em salvaguarda de FOR): a rolagem não é bloqueada, só avisa. */
  falhaAutomatica?: string[]
  /** Detalhes do bônus para a dica ("+2 · Fúria") e lembretes ("• Vantagem: … (Amedrontado)"). */
  detalhes?: string[]
  /** Chamado quando os dados terminam de cair (o crítico guarda o 20 natural aqui). */
  aoRolar?: (rolagem: Rolagem) => void
}

/**
 * Tudo o que é de um sistema de jogo (`features/fichas/sistemas/<slug>/`). A página da ficha é
 * genérica: ela só conhece esta definição, escolhida pelo sistema da campanha (`registro.ts`).
 */
export interface DefinicaoDeSistema<D, C = unknown> {
  /** O mesmo `system.slug` da API. */
  slug: string
  nome: string
  /** Versão atual do `data` (o campo `version` gravado na ficha). */
  versao: number
  /**
   * Lê o `data` da API: migra versões antigas e preenche o que falta com os padrões. Nunca
   * quebra: valor inválido vira o padrão (e o que veio continua gravado até ser editado).
   */
  lerDados: (bruto: unknown) => D
  /** O `data` de uma ficha nova (usado pelo "Nova ficha"). */
  dadosIniciais: () => D
  cards: DefinicaoDeCard[]
  layoutPadrao: PosicaoDoCard[]
  abas: AbaDoCelular[]
  /** O topo fixo do celular (retrato e nome ficam com a página). */
  TopoDoCelular: ComponentType
  /** A linha abaixo do nome no cabeçalho (ex.: "Elfo · Patrulheiro 5"). */
  resumo: (dados: D) => string
  /** Ações do sistema no cabeçalho, perto do nível e da classe (ex.: "Subir de nível"). */
  AcoesDoCabecalho?: ComponentType
  CamposDoPersonagem?: ComponentType<PropsDoEditarPersonagem<D>>
  /** O passo a passo do "Nova ficha" (sem ele, só o formulário simples). */
  AssistenteDeCriacao?: ComponentType<PropsDoAssistente>
  /**
   * Tudo o que a ficha rola, com a fórmula já calculada. Só entra o que dá para rolar (ex.: dano
   * com fórmula válida no campo).
   */
  testes: (dados: D, catalogo?: unknown) => TesteDaFicha[]
  /**
   * O conteúdo que o `testes` precisa além do `data` (o catálogo do D&D), carregado sob demanda.
   * É um hook: quem rola fora da ficha (bandeja, pedido do mestre) chama e passa o resultado.
   */
  useCatalogo?: (dados: D | undefined) => unknown
  /** As contas do sistema (funções puras). */
  calculos: C
  /** Os textos dos "i", por termo. */
  dicas: Record<string, string>
}
