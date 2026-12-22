import type { DadosFu } from './dados'
import { slTotal } from './motor'

/**
 * Gadgets do Tinkerer (livro básico, p. 207–211): cada SL dá o básico de um tipo de invenção, ou o
 * avançado de um que já tem o básico, ou o superior de um que já tem o avançado.
 */

export type TipoDeGadget = 'alchemy' | 'infusions' | 'magitech'

export const TIPOS_DE_GADGET: TipoDeGadget[] = ['alchemy', 'infusions', 'magitech']

export const NOME_DO_GADGET: Record<TipoDeGadget, string> = {
  alchemy: 'Alquimia',
  infusions: 'Infusões',
  magitech: 'Tecnomagia',
}

export const NOME_DO_DEGRAU = ['Nenhum', 'Básico', 'Avançado', 'Superior'] as const

/** O que cada degrau dá, em palavras nossas (a ação Inventory, p. 208–211). */
export const EFEITO_DO_GADGET: Record<TipoDeGadget, [string, string, string]> = {
  alchemy: [
    'Ação Inventário: 3 PI, rola 2d20 para uma poção, um dado para o alvo e outro para o efeito.',
    'Avançada: 4 PI e 3d20.',
    'Superior: 5 PI e 4d20.',
  ],
  infusions: [
    'Ao atingir com um ataque, 2 PI: +5 de dano e o dano vira gelo, fogo ou raio (Crio, Piro, Volt).',
    'Mais Ciclone (ar), Exorcismo (luz), Sísmico (terra) e Sombra (trevas).',
    'Mais Vampiro (recupera PV ou PM pela metade do PV tirado) e Peçonha (veneno e envenena).',
  ],
  magitech: [
    'Sobreposição Tecnomágica: ação e 10 PM para tomar um construto ou elemental não senciente com condições.',
    'Magicanhão: 2 PI para criar uma arma de fogo (DES + AST +1, dano RA + 10) com o tipo de dano à escolha.',
    'Magisferas: três feitiços de Elementalista, Entropista ou Espiritualista, conjurados por 2 PI (+1 no nível 20 e +1 no 40).',
  ],
}

/** Quantos degraus de Gadgets a ficha já usou. */
export const degrausUsados = (d: DadosFu) => TIPOS_DE_GADGET.reduce((s, t) => s + d.gadgets[t], 0)

/** O SL de Gadgets do personagem: é o número de degraus a que ele tem direito. */
export const degrausDevidos = (d: DadosFu) => slTotal(d, 'gadgets')
