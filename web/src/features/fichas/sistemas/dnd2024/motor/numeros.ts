import type { Ativacao, Efeito, Recarga } from '@/lib/api/conteudo'
import type { Atributo, Pericia, Tamanho } from '../dados'

/**
 * O que o motor devolve: cada número com as partes que o formam (para a dica "de onde vem") e os
 * lembretes dos efeitos com `when`, que não entram na conta.
 */

/** Uma parte de um número. `sinal`: "+3"; `simples`: "16"; `oculto`: só o rótulo. */
export interface Parte {
  rotulo: string
  valor: number
  formato?: 'sinal' | 'simples' | 'oculto'
}

/** De onde vem cada vantagem, desvantagem e falha automática de um d20 (condição, ativação, item). */
export interface ModosDoD20 {
  vantagens: string[]
  desvantagens: string[]
  falha: string[]
}

export interface Numero {
  valor: number
  partes: Parte[]
  /** Efeitos com `when` (e o que o motor não aplica): só aparecem na dica. */
  lembretes: string[]
  /** Dados que entram na rolagem junto com o bônus ("+1d4", "-1d4"): Bênção, Perdição. */
  dados?: string
  /** Vantagens, desvantagens e falhas automáticas deste d20 (sem o seletor da bandeja). */
  d20?: ModosDoD20
}

/**
 * Um efeito de ataque ou de dano de uma ativação, item, condição ou ajuste, já resolvido: o motor
 * não sabe qual ataque da ficha é (arma, atributo), então `ataques.ts` filtra por tipo e atributo.
 */
export interface EfeitoDaRolagem {
  alvo: 'attackRoll' | 'damageRoll'
  modo: Efeito['mode']
  /** Valor numérico (já com contador e modificador resolvidos). */
  valor?: number
  /** Valor em dados ("1d6"). */
  dado?: string
  origem: string
  quando?: string
  attackKind?: Efeito['attackKind']
  abilities?: Atributo[]
  damageTypes?: string[]
  lado: 'self' | 'against'
}

export type NivelDeTreino = 'none' | 'proficient' | 'expert'

export interface ItemDeProficiencia {
  nome: string
  /** De onde vem ("Guerreiro", "Soldado"). */
  origem: string
}

export interface SentidoDoCatalogo {
  kind: 'darkvision' | 'blindsight' | 'tremorsense' | 'truesight'
  metros: number
  origem: string
}

export interface DefesaDoCatalogo {
  type: 'resistance' | 'immunity' | 'vulnerability'
  texto: string
  origem: string
}

export type Movimento = 'walk' | 'swim' | 'climb' | 'fly' | 'burrow'

/** CD e ataque de magia com um atributo de conjuração. */
export interface CdEAtaque {
  cd: Numero
  ataque: Numero
}

/** A conjuração de uma classe da ficha (cada classe tem o seu atributo e o seu limite). */
export interface ConjuracaoDaClasse extends CdEAtaque {
  /** Slug da classe (o `source` das magias dela). */
  classe: string
  nome: string
  atributo: Atributo
  /** Limite de magias preparadas pela tabela da classe no nível dela. */
  preparadas: number
}

/** Um contador do conteúdo com o máximo calculado (usos de Fúria, Inspiração de Bardo). */
export interface RecursoDaFicha {
  id: string
  nome: string
  maximo: number
  recarga: Recarga
  /** Recupera uma parte num descanso (Fúria: 1 no descanso curto). */
  parcial?: { em: Recarga; quantidade: number }
  /** Item com cargas: `dawn` recupera no amanhecer; `recupera` é o texto do item. */
  carga?: { recupera?: string }
  origem: string
}

/** Uma ação com ativação da ficha (Fúria, Escudo Arcano, Casca de Metal). */
export interface AtivacaoDaFicha {
  id: string
  nome: string
  /** De quem vem ("Bárbaro", "Marca do Caçador", "Anel de Proteção"). */
  origem: string
  via: 'caracteristica' | 'magia' | 'item' | 'talento' | 'especie'
  /** A magia que dá a ativação (só se liga conjurando). */
  magiaId?: string
  ativacao: Ativacao
  /** Nível na classe que dá a ativação (PV temporário da Forma Selvagem). */
  nivelDaClasse?: number
  ligada: boolean
}

export interface Numeros {
  /** Os números saíram do catálogo (false: os provisórios do `calculos.ts`, sem dica de origem). */
  doCatalogo: boolean
  nivel: number
  proficiencia: Numero
  atributos: Record<Atributo, { valor: Numero; mod: number }>
  testesDeAtributo: Record<Atributo, Numero>
  salvaguardas: Record<Atributo, { treino: 'none' | 'proficient'; bonus: Numero }>
  pericias: Record<Pericia, { treino: NivelDeTreino; bonus: Numero }>
  passivas: Record<'perception' | 'investigation' | 'insight', Numero>
  iniciativa: Numero
  ca: Numero
  pvMaximo: Numero
  /** Metros. Sem o deslocamento, a chave fica de fora. */
  deslocamento: { walk: Numero } & Partial<Record<Exclude<Movimento, 'walk'>, Numero>>
  /** Deslocamento vindo do catálogo (a espécie tem ref): os campos manuais ficam ocultos. */
  deslocamentoDoCatalogo: boolean
  tamanho: { valor: Tamanho; opcoes: Tamanho[]; doCatalogo: boolean }
  /** Os sentidos do catálogo (os manuais somam na tela). */
  sentidos: SentidoDoCatalogo[]
  /** As defesas do catálogo (as manuais somam na tela). */
  defesas: DefesaDoCatalogo[]
  proficiencias: Record<'armor' | 'weapon' | 'tool' | 'language', ItemDeProficiencia[]>
  /** `cd`/`ataque`: os do atributo padrão (o da 1ª classe que conjura, ou o manual). */
  conjuracao: {
    atributo: Atributo
    doCatalogo: boolean
    cd: Numero
    ataque: Numero
    /** Os de cada atributo (a CD de cada magia sai do atributo da classe dela). */
    porAtributo: Record<Atributo, CdEAtaque>
    porClasse: ConjuracaoDaClasse[]
  }
  /**
   * Espaços de magia máximos (índice 0 = nível 1): da tabela da classe, ou da multiclasse com
   * duas ou mais classes que conjuram; sem catálogo, os manuais. O Pacto do Bruxo fica separado.
   */
  espacos: {
    doCatalogo: boolean
    magia: number[]
    pacto: { quantidade: number; nivel: number } | null
    /** De onde vem ("Clérigo 3", "Multiclasse: nível de conjurador 5"). */
    origem: string
  }
  recursos: RecursoDaFicha[]
  ativacoes: AtivacaoDaFicha[]
  /** Há armadura pesada equipada (encerra a Fúria). */
  armaduraPesada: boolean
  /** A exaustão (12.6): −2 × nível em todo d20, −1,5 m × nível no deslocamento; nível 6 é morte. */
  exaustao: { nivel: number; penalidadeD20: number; morte: boolean }
  /** Armadura sem treino (desvantagem em d20 de FOR e DES); null se treinado. */
  semTreinoEmArmadura: string | null
  /** Efeitos de ataque e de dano para `ataques.ts` casar com cada ataque da ficha. */
  efeitosDeRolagem: EfeitoDaRolagem[]
  /** Ataques por ação (Ataque Extra): o maior das características, sem somar entre classes. */
  ataquesPorAcao: number
  carga: { capacidade: Numero }
  /** Avisos visíveis na ficha (armadura sem treino). */
  avisos: string[]
}

/** Um número sem partes (os provisórios). */
export const simples = (valor: number): Numero => ({ valor, partes: [], lembretes: [] })

/** "+3", "−1", "+0" (com o sinal de menos tipográfico). */
export const comSinal = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`)

/** Número com vírgula e até uma casa ("4,5"). */
export const decimal = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')

const numero = (n: number, unidade: string) =>
  `${n < 0 ? '−' : ''}${decimal(Math.abs(n))}${unidade}`

const textoDaParte = (p: Parte, unidade: string) =>
  p.formato === 'oculto'
    ? p.rotulo
    : p.formato === 'simples'
      ? `${p.rotulo} ${numero(p.valor, unidade)}`
      : `${p.rotulo} ${p.valor < 0 ? '' : '+'}${numero(p.valor, unidade)}`

/**
 * A dica de um número: "CA 16 = Cota de Malha 16 + Escudo 2" e, embaixo, os lembretes.
 * `sinal`: o total com sinal ("Salvaguarda de CON +5"); `unidade`: " m", " kg".
 */
export function explicar(
  nome: string,
  n: Numero,
  { sinal = false, unidade = '' }: { sinal?: boolean; unidade?: string } = {},
) {
  const total = sinal ? comSinal(n.valor) : numero(n.valor, unidade)
  const conta = n.partes.length
    ? `${nome} ${total} = ${n.partes.map((p) => textoDaParte(p, unidade)).join(' + ')}`
    : `${nome} ${total}`
  return [conta, ...n.lembretes.map((l) => `• ${l}`)].join('\n')
}
