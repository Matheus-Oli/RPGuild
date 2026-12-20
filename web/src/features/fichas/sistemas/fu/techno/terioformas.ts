import type { Atributo } from '../dados'
import type { Aprendivel } from '../atlas/aprendidos'

/**
 * As terioformas do Mutant (Atlas Techno Fantasy, p. 156–157). Nomes em inglês incertos (glossário);
 * resumos nossos. O motor lê só duas coisas: o dado de atributo um tamanho maior (`dadoMaior`) e a
 * Defense fixa da Placophora; o resto é lembrete.
 */

export interface Terioforma extends Aprendivel {
  /** As criaturas que o mestre pode usar como inspiração para a Genoclepsis. */
  inspiracao: string
  /** O atributo cujo dado atual conta como um tamanho maior (até d12). */
  dadoMaior?: Atributo
}

export const TERIOFORMAS: Terioforma[] = [
  {
    id: 'amphibian',
    nome: 'Amphibian',
    inspiracao: 'anfíbios, criaturas com regeneração, monstros aquáticos',
    resumo:
      'Respira debaixo da água e enxerga bem na penumbra. Ao recuperar HP, recupera 5 a mais e pode se livrar de uma condição.',
  },
  {
    id: 'arpatid',
    nome: 'Arpatid',
    inspiracao: 'lobos, aves de rapina, criaturas de sentidos de caça aguçados',
    dadoMaior: 'ins',
    resumo:
      'INS um tamanho maior (até d12). Na primeira vez no turno que causa dano, se uma das criaturas está em Crisis, +5 de dano a cada uma dessas criaturas.',
  },
  {
    id: 'dynamotheria',
    nome: 'Dynamotheria',
    inspiracao: 'ursos, dinossauros, criaturas de tamanho e força descomunais',
    dadoMaior: 'mig',
    resumo:
      'MIG um tamanho maior (até d12). Ao ter sucesso num teste para avançar ou apagar um Clock que inclua MIG, preenche ou apaga 1 seção a mais.',
  },
  {
    id: 'electrophora',
    nome: 'Electrophora',
    inspiracao: 'criaturas elétricas, elementais do raio, robôs',
    resumo:
      'Todo o dano de ataques e feitiços vira bolt. Inimigos que perdem 20 HP ou mais com seus ataques desarmados de bolt ficam slow.',
  },
  {
    id: 'neurophagoid',
    nome: 'Neurophagoid',
    inspiracao: 'parasitas, mortos-vivos, criaturas que se alimentam de almas',
    resumo: 'Ao usar Biophagy, recupera também 4 + o SL de Theriomorphosis em MP.',
  },
  {
    id: 'pyrophora',
    nome: 'Pyrophora',
    inspiracao: 'besouros-bombardeiros, camarões-de-estalo, elementais de fogo',
    resumo:
      'Todo o dano de ataques e feitiços vira fire. Inimigos que perdem 20 HP ou mais com seus ataques desarmados de fire ficam dazed.',
  },
  {
    id: 'placophora',
    nome: 'Placophora',
    inspiracao: 'crustáceos, tartarugas, criaturas blindadas e veículos',
    resumo: 'Sua Defense vale 13 + metade do SL de Theriomorphosis (se a atual for melhor, use-a).',
  },
  {
    id: 'pneumophora',
    nome: 'Pneumophora',
    inspiracao: 'moluscos a jato, grandes feras aladas, foguetes',
    resumo:
      'Todo o dano de ataques e feitiços vira air. Inimigos que perdem 20 HP ou mais com seus ataques desarmados de air ficam weak.',
  },
  {
    id: 'polypoda',
    nome: 'Polypoda',
    inspiracao: 'lulas, polvos, criaturas com tentáculos ou vinhas',
    resumo: 'Seus ataques desarmados ganham multi (3).',
  },
  {
    id: 'pterotheria',
    nome: 'Pterotheria',
    inspiracao: 'morcegos, pássaros, insetos alados, criaturas voadoras',
    resumo:
      'Você voa: ataques corpo a corpo alcançam criaturas voadoras e só voadores (ou quem alcança alvos voadores) o acertam corpo a corpo. Sem espaço para voar, perde o benefício; ao sofrer dano air, bolt ou ice em conflito, perde até o seu próximo turno.',
  },
  {
    id: 'tachytheria',
    nome: 'Tachytheria',
    inspiracao: 'gatos, gazelas, lebres, criaturas ágeis e rápidas',
    dadoMaior: 'dex',
    resumo:
      'DEX um tamanho maior (até d12). Ao ter sucesso num teste para avançar ou apagar um Clock que inclua DEX, preenche ou apaga 1 seção a mais.',
  },
  {
    id: 'toxicophora',
    nome: 'Toxicophora',
    inspiracao: 'aranhas, cobras, gosmas tóxicas e outras criaturas venenosas',
    resumo:
      'Todo o dano de ataques e feitiços vira poison. Inimigos que perdem 20 HP ou mais com seus ataques desarmados de poison ficam poisoned.',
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
