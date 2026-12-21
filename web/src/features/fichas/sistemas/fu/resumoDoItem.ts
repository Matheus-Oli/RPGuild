import type { Atributo, ItemDoInventario, TipoDeItem } from './dados'
import { NOME_DA_CATEGORIA } from './equipamento'
import type { Espaco } from './inventario'
import { numerosDaArma, numerosDaProtecao } from './motor'
import { textoDaQuality } from './raros'
import { NOME_DO_ATRIBUTO, nomeDoCodigo } from './textos'

export const sigla = (a: Atributo) => NOME_DO_ATRIBUTO[a].sigla
export const sinal = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '')

export const NOME_DO_ESPACO: Record<Espaco, string> = {
  mainHand: 'Mão principal',
  offHand: 'Mão secundária',
  armor: 'Armadura',
  accessory: 'Acessório',
}

export const NOME_DO_TIPO: Record<TipoDeItem, string> = {
  weapon: 'Arma',
  armor: 'Armadura',
  shield: 'Escudo',
  accessory: 'Acessório',
  other: 'Outro',
}

/** "DES + AST +1 · RA + 6 físico · uma mão · corpo a corpo · marcial". */
export function resumoDoItem(item: ItemDoInventario) {
  const arma = numerosDaArma(item)
  if (arma)
    return [
      NOME_DA_CATEGORIA[arma.categoria],
      `${sigla(arma.precisao[0])} + ${sigla(arma.precisao[1])}${arma.bonusDePrecisao ? ` ${sinal(arma.bonusDePrecisao)}` : ''}`,
      `RA${arma.dano ? ` ${sinal(arma.dano).replace(/^([+−])/, '$1 ')}` : ''} ${nomeDoCodigo(arma.tipoDeDano)}`,
      arma.duasMaos ? 'duas mãos' : 'uma mão',
      arma.distancia ? 'à distância' : 'corpo a corpo',
      arma.marcial ? 'marcial' : '',
    ]
      .filter(Boolean)
      .join(' · ')
  const p = numerosDaProtecao(item)
  if (!p) return ''
  const defesa =
    p.defesaFixa != null
      ? `Defesa ${p.defesaFixa}`
      : item.kind === 'armor'
        ? `Defesa DES ${sinal(p.defesa)}`.trim()
        : p.defesa
          ? `Defesa ${sinal(p.defesa)}`
          : ''
  const magica =
    item.kind === 'armor'
      ? `Def. Mágica AST ${sinal(p.defesaMagica)}`.trim()
      : p.defesaMagica
        ? `Def. Mágica ${sinal(p.defesaMagica)}`
        : ''
  return [
    defesa,
    magica,
    p.initiative ? `Iniciativa ${sinal(p.initiative)}` : '',
    p.marcial ? 'marcial' : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

/** "Bulwark: +1 na Defense." ou o efeito próprio; vazio no item comum. */
export function linhaDaQuality(item: ItemDoInventario) {
  const q = item.rare?.quality
  if (!q) return ''
  const texto = textoDaQuality(q)
  return q.name ? `${q.name}: ${texto}` : texto
}
