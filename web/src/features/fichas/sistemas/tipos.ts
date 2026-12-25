import type { LucideIcon } from 'lucide-react'
import type { ComponentType } from 'react'
import type { DesenharFolha } from '../folha/folhaEmPdf'
import type { No } from '@/features/documentos/arquivos/texto'
import type { DetalheDaCampanha, OpcoesDeRegras } from '@/lib/api/campanhas'
import type { Dificuldade, Rolagem, TesteEnviado, TipoDeDano } from '@/lib/api/rolagens'
import type { Invocacoes } from '@/features/rolagens/AcoesDoFu'
import type { Tour } from '@/features/tours/tipos'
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
  /** O "i" com os números da ficha aberta, no lugar do texto fixo de `dica`. */
  Dica?: ComponentType<{ tour?: string }>
  icone: LucideIcon
  Componente: ComponentType
  /** Algo pequeno no cabeçalho, antes do botão de recolher (ex.: a carga do inventário). */
  NoCabecalho?: ComponentType
  /** Tamanho mínimo na grade do PC, em colunas e linhas. */
  minimo: { w: number; h: number }
  recolhivel: boolean
  /** O `data-tour` do card, para o passo do tour que o destaca (na grade do PC e nas abas do celular). */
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
  campanhaId: string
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
  | 'skill'
  | 'ability'
  | 'saving_throw'
  | 'initiative'
  | 'attack'
  | 'damage'
  | 'spell'
  | 'other'
  /** Call of Cthulhu: o teste de Sorte e o de Sanidade (não se forçam nem aceitam Sorte gasta). */
  | 'luck'
  | 'sanity'
  /** Fabula Ultima: o Check de dois atributos. */
  | 'fu_check'

/** As categorias que a API aceita no `check` da rolagem e no pedido de teste do mestre. */
export const CATEGORIAS_COM_CHECK: CategoriaDoTeste[] = [
  'skill',
  'ability',
  'saving_throw',
  'initiative',
  'luck',
  'sanity',
  'fu_check',
]

/**
 * O `check` da API (perícia, atributo, salvaguarda, iniciativa, Sorte e Sanidade; no Call of
 * Cthulhu também o ataque com valor e o que o sistema marcar com `enviaCheck`), ou null. No Call of
 * Cthulhu vai com o valor, e o servidor grava o nível de sucesso.
 */
export const checkDoTeste = (
  teste: Pick<
    TesteDaFicha,
    | 'categoria'
    | 'key'
    | 'alvo'
    | 'perdaDeSanidade'
    | 'alvoDeInt'
    | 'dificuldade'
    | 'enviaCheck'
    | 'atributos'
    | 'dl'
    | 'arma'
    | 'alvoDoConflito'
    | 'feitico'
    | 'alvosDoFeitico'
    | 'estudoDoNpc'
  >,
): TesteEnviado | null =>
  CATEGORIAS_COM_CHECK.includes(teste.categoria) ||
  (teste.categoria === 'attack' && teste.alvo != null) ||
  teste.enviaCheck
    ? {
        type: teste.categoria,
        key: teste.key,
        ...(teste.alvo != null ? { target: teste.alvo } : {}),
        ...(teste.atributos ? { attributes: teste.atributos } : {}),
        ...(teste.atributos && teste.dl != null ? { dl: teste.dl } : {}),
        ...(teste.atributos && teste.arma ? { weapon: teste.arma } : {}),
        ...(teste.atributos && teste.arma && teste.alvoDoConflito
          ? { targetId: teste.alvoDoConflito }
          : {}),
        ...(teste.atributos && teste.estudoDoNpc ? { studyNpc: teste.estudoDoNpc } : {}),
        ...(teste.atributos && teste.feitico ? { spell: teste.feitico } : {}),
        ...(teste.atributos && teste.feitico && teste.alvosDoFeitico?.length
          ? { targetIds: teste.alvosDoFeitico }
          : {}),
        ...(teste.alvo != null && teste.dificuldade && teste.dificuldade !== 'regular'
          ? { difficulty: teste.dificuldade }
          : {}),
        ...(teste.alvo != null && teste.categoria === 'sanity' && teste.perdaDeSanidade?.trim()
          ? {
              sanityLoss: teste.perdaDeSanidade.trim(),
              ...(teste.alvoDeInt != null ? { intTarget: teste.alvoDeInt } : {}),
            }
          : {}),
      }
    : null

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
  /**
   * Call of Cthulhu: o valor contra o qual o d100 é rolado. Com ele, a fórmula é um 1d100 sozinho,
   * aceita dados de bônus e de penalidade, e o nível de sucesso vem gravado na rolagem.
   */
  alvo?: number
  /**
   * Call of Cthulhu, teste de Sanidade: a perda no formato do livro ("1/1d6"). O servidor rola o
   * lado do nível junto do teste, e a ficha desconta (`depoisDeRolar`).
   */
  perdaDeSanidade?: string
  /** Com a perda: a INT, para o servidor rolar o teste de INT se a perda for de 5 ou mais. */
  alvoDeInt?: number
  /**
   * Call of Cthulhu, com `alvo`: a dificuldade (alcance da arma de fogo, primeira conjuração). Vai
   * gravada com a rolagem, e o alerta diz se passou.
   */
  dificuldade?: Dificuldade
  /**
   * Call of Cthulhu, com `alvo`: dados de bônus (positivo) ou de penalidade (negativo) do próprio
   * teste (mirar, queima-roupa, manobra contra alguém maior). Somam com os do seletor.
   */
  extrasDoTeste?: number
  /**
   * Call of Cthulhu, no combate pedido pelo mestre: `luta` serve para atacar e para contra-atacar
   * (perícias de Lutar e armas de corpo a corpo); `esquiva`, só para defender.
   */
  combate?: 'luta' | 'esquiva'
  /** Manda o `check` mesmo fora das categorias de teste (a conjuração, para a ficha descontar). */
  enviaCheck?: boolean
  /**
   * Fabula Ultima: os dois atributos do Check, na ordem dos dados. Com eles, a fórmula é de dois
   * dados de atributo (aceita o modificador situacional), e o servidor grava HR, Critical e Fumble.
   */
  atributos?: string[]
  /** Fabula Ultima, com `atributos`: a Difficulty Level; o servidor grava se passou. */
  dl?: number
  /** Fabula Ultima, ataque (Accuracy Check): a arma, o "n" do dano e o tipo; o servidor grava o dano. */
  arma?: {
    name: string
    damage: number
    damageType: TipoDeDano
    magic?: boolean
    /** Ataque com duas armas (p. 69): o HR conta 0 no dano. */
    noHighRoll?: boolean
    /** Arcano da Espada fundido: o dano não tem tipo (Affinities não contam). */
    untyped?: boolean
  }
  /** Fabula Ultima, ataque: o id do alvo do conflito (a Defense vem dele, no servidor). */
  alvoDoConflito?: string
  /** Fabula Ultima, feitiço ofensivo (Magic Check): o nome e, se causa dano, o "n" e o tipo. */
  feitico?: { name: string; damage?: number; damageType?: TipoDeDano }
  /** Fabula Ultima, feitiço ofensivo: os alvos do conflito (um Magic Check para todos). */
  alvosDoFeitico?: string[]
  /** Fabula Ultima, Estudar um NPC (chave `study`): o id da ficha do NPC em cena. */
  estudoDoNpc?: string
}

export type TipoDeRolagem = 'd20' | 'd100' | 'fu'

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
  /** O que fica à vista ao rolar: abaixo do painel Rolagens no PC, dentro do topo fixo no celular. */
  SempreAVista?: ComponentType
  /** O tour da ficha deste sistema (sem ele, vale o tour `character`, do D&D). */
  tour?: Tour
  /** A linha abaixo do nome no cabeçalho (ex.: "Elfo · Patrulheiro 5"). */
  resumo: (dados: D) => string
  /** A ficha como documento, para baixar em PDF, Word ou Markdown (as anotações entram no fim). */
  paraBaixar?: (dados: D, contexto: { catalogo: unknown; regras: OpcoesDeRegras }) => No[]
  /** O PDF da ficha, desenhado como uma ficha de papel (sem ela, sai o texto do `paraBaixar`). */
  folha?: () => Promise<DesenharFolha<D>>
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
  /**
   * Como o sistema rola: `d20` (padrão: o seletor de vantagem e desvantagem), `d100` (Call of
   * Cthulhu: dados de bônus e de penalidade, níveis de sucesso, forçar e gastar Sorte) ou `fu`
   * (Fabula Ultima: dois dados de atributo, modificador situacional, Traits e Bonds).
   */
  rolagem?: TipoDeRolagem
  /**
   * Depois de uma rolagem com esta ficha (pela ficha, pela bandeja ou pelo pedido): o que muda no
   * `data` (ex.: a marca de melhoria da perícia no sucesso), ou null. `oposto`: a rolagem
   * respondeu a um teste oposto. `npc`: a ficha é de NPC.
   */
  depoisDeRolar?: (
    dados: D,
    rolagem: Rolagem,
    contexto: { oposto: boolean; npc: boolean },
  ) => Remendo<D> | null
  /** Fabula Ultima: os Traits e Bonds que dá para invocar, e o Fabula Point que cada vez custa. */
  invocacoes?: {
    ler: (dados: D) => Invocacoes
    gastar: (dados: D) => Remendo<D>
    /** Quando a ficha invoca (padrão: só personagem de jogador; o Villain evoca com Pontos de Ultima). */
    valem?: (dados: D, npc: boolean) => boolean
  }
  /** Call of Cthulhu: a Sorte que dá para gastar depois de rolar, e como ela sai da ficha. */
  sorte?: {
    atual: (dados: D) => number
    gastar: (dados: D, pontos: number) => Remendo<D>
    /** A mesa deixa gastar Sorte (Call of Cthulhu: a regra opcional nas Regras da mesa). */
    mesaDeixa?: (opcoes: OpcoesDeRegras) => boolean
  }
  /**
   * Outra forma da ficha, escolhida pelo `data` (Call of Cthulhu: a ficha simplificada de NPC e
   * criatura): troca os cards, o layout padrão e as abas do celular. Devolva sempre o mesmo objeto
   * para a mesma forma (a página compara por identidade); null = a forma de sempre.
   */
  variante?: (
    dados: D,
  ) => Pick<DefinicaoDeSistema<D, C>, 'cards' | 'layoutPadrao' | 'abas' | 'tour'> | null
  /**
   * Hook (roda dentro da ficha aberta): os ids dos cards que esta mesa não mostra (ex.: o Fabula Ultima esconde
   * "Materiais e fabricação" quando a regra opcional está desligada). Sem ele, todos aparecem.
   */
  useCardsOcultos?: () => string[]
  /** As contas do sistema (funções puras). */
  calculos: C
  /** Os textos dos "i", por termo. */
  dicas: Record<string, string>
}
