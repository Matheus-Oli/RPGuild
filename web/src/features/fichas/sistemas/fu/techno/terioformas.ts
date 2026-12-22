import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Atributo } from '../dados'
import type { Aprendivel } from '../atlas/aprendidos'

/**
 * As terioformas do Mutant (Atlas Techno Fantasy, p. 156–157). Nomes em inglês incertos (glossário);
 * resumos nossos. O motor lê o dado de atributo um tamanho maior (`dadoMaior`), a Defense fixa da
 * Placophora, o tipo de dano trocado (`tipoDeDano`), a seção a mais no relógio (`relogio`), o multi
 * do desarmado (Polypoda), os +5 PV ao recuperar (Amphibian), os +5 de dano contra quem está em
 * crise (Arpatid) e os PM da Biofagia (Neurophagoid); o resto é lembrete.
 */

export interface Terioforma extends Aprendivel {
  /** As criaturas que o mestre pode usar como inspiração para a Genoclepsis. */
  inspiracao: string
  /** O atributo cujo dado atual conta como um tamanho maior (até d12). */
  dadoMaior?: Atributo
  /** Todo o dano de ataques e feitiços vira este tipo. */
  tipoDeDano?: TipoDeDano
  /** Sucesso num teste com este atributo, para mexer num relógio: 1 seção a mais. */
  relogio?: Atributo
}

export const TERIOFORMAS: Terioforma[] = [
  {
    id: 'amphibian',
    nome: 'Anfíbia',
    inspiracao: 'anfíbios, criaturas com regeneração, monstros aquáticos',
    resumo:
      'Respira debaixo da água e enxerga bem na penumbra. Ao recuperar PV, recupera 5 a mais e pode se livrar de uma condição.',
  },
  {
    id: 'arpatid',
    nome: 'Arpátida',
    inspiracao: 'lobos, aves de rapina, criaturas de sentidos de caça aguçados',
    dadoMaior: 'ins',
    resumo:
      'AST um tamanho maior (até d12). Na primeira vez no turno que causa dano, se uma das criaturas está em crise, +5 de dano a cada uma dessas criaturas.',
  },
  {
    id: 'dynamotheria',
    relogio: 'mig',
    nome: 'Dinamotéria',
    inspiracao: 'ursos, dinossauros, criaturas de tamanho e força descomunais',
    dadoMaior: 'mig',
    resumo:
      'VIG um tamanho maior (até d12). Ao ter sucesso num teste para avançar ou apagar um relógio que inclua VIG, preenche ou apaga 1 seção a mais.',
  },
  {
    id: 'electrophora',
    tipoDeDano: 'bolt',
    nome: 'Eletrófora',
    inspiracao: 'criaturas elétricas, elementais do raio, robôs',
    resumo:
      'Todo o dano de ataques e feitiços vira raio. Inimigos que perdem 20 PV ou mais com seus ataques desarmados de raio ficam lentos.',
  },
  {
    id: 'neurophagoid',
    nome: 'Neurofagoida',
    inspiracao: 'parasitas, mortos-vivos, criaturas que se alimentam de almas',
    resumo: 'Ao usar Biofagia, recupera também 4 + o NP de Teriomorfose em PM.',
  },
  {
    id: 'pyrophora',
    tipoDeDano: 'fire',
    nome: 'Pirófora',
    inspiracao: 'besouros-bombardeiros, camarões-de-estalo, elementais de fogo',
    resumo:
      'Todo o dano de ataques e feitiços vira fogo. Inimigos que perdem 20 PV ou mais com seus ataques desarmados de fogo ficam atordoados.',
  },
  {
    id: 'placophora',
    nome: 'Placófora',
    inspiracao: 'crustáceos, tartarugas, criaturas blindadas e veículos',
    resumo: 'Sua Defesa vale 13 + metade do NP de Teriomorfose (se a atual for melhor, use-a).',
  },
  {
    id: 'pneumophora',
    tipoDeDano: 'air',
    nome: 'Pneumófora',
    inspiracao: 'moluscos a jato, grandes feras aladas, foguetes',
    resumo:
      'Todo o dano de ataques e feitiços vira ar. Inimigos que perdem 20 PV ou mais com seus ataques desarmados de ar ficam fracos.',
  },
  {
    id: 'polypoda',
    nome: 'Polípoda',
    inspiracao: 'lulas, polvos, criaturas com tentáculos ou vinhas',
    resumo: 'Seus ataques desarmados ganham multi (3).',
  },
  {
    id: 'pterotheria',
    nome: 'Pterotéria',
    inspiracao: 'morcegos, pássaros, insetos alados, criaturas voadoras',
    resumo:
      'Você voa: ataques corpo a corpo alcançam criaturas voadoras e só voadores (ou quem alcança alvos voadores) o acertam corpo a corpo. Sem espaço para voar, perde o benefício; ao sofrer dano de ar, raio ou gelo em conflito, perde até o seu próximo turno.',
  },
  {
    id: 'tachytheria',
    relogio: 'dex',
    nome: 'Taquitéria',
    inspiracao: 'gatos, gazelas, lebres, criaturas ágeis e rápidas',
    dadoMaior: 'dex',
    resumo:
      'DES um tamanho maior (até d12). Ao ter sucesso num teste para avançar ou apagar um relógio que inclua DES, preenche ou apaga 1 seção a mais.',
  },
  {
    id: 'toxicophora',
    tipoDeDano: 'poison',
    nome: 'Toxicófora',
    inspiracao: 'aranhas, cobras, gosmas tóxicas e outras criaturas venenosas',
    resumo:
      'Todo o dano de ataques e feitiços vira veneno. Inimigos que perdem 20 PV ou mais com seus ataques desarmados de veneno ficam envenenados.',
  },
]

/** A terioforma pelo id. */
export const terioformaDoCatalogo = (id: string) => TERIOFORMAS.find((t) => t.id === id)

/** Quantas terioformas dá para manifestar de uma vez: duas, ou três com Greater Theriomorphosis. */
export const maximoDeTerioformas = (temGreater: boolean) => (temGreater ? 3 : 2)

/** O custo em HP de manifestar: um terço do HP atual, para baixo. */
export const custoDeTeriomorfose = (hpAtual: number) => Math.floor(hpAtual / 3)

/** O custo em MP de estender as terioformas para a próxima cena. */
export const CUSTO_DE_ESTENDER = 10

/** As terioformas manifestadas, do catálogo. */
const ativas = (ids: readonly string[]) =>
  ids.map(terioformaDoCatalogo).filter((t): t is Terioforma => !!t)

/** O tipo que todo o dano de ataques e feitiços vira (a primeira terioforma que troca), ou null. */
export function tipoDaTerioforma(ids: readonly string[]) {
  const t = ativas(ids).find((x) => x.tipoDeDano)
  return t?.tipoDeDano ? { tipo: t.tipoDeDano, nome: t.nome } : null
}

/** A terioforma que dá 1 seção a mais num relógio com estes atributos (o nome), ou null. */
export const terioformaDoRelogio = (ids: readonly string[], atributos: readonly string[]) =>
  ativas(ids).find((t) => t.relogio && atributos.includes(t.relogio))?.nome ?? null

/** Anfíbia: ao recuperar PV, 5 a mais. */
export const PV_A_MAIS_DA_ANFIBIA = 5
/** Arpátida: +5 de dano em cada criatura em crise, na primeira vez no turno. */
export const DANO_DA_ARPATIDA = 5
/** Polípoda: o multi dos ataques desarmados. */
export const MULTI_DA_POLIPODA = 3
