import {
  textoDaRef,
  type Ref,
  type RegistroDoConteudo,
  type TipoDoConteudo,
} from '@/lib/api/conteudo'
import { ATRIBUTOS, type DadosDnd2024, type ItemDoInventario, type Magia } from '../dados'
import { NOME_DO_ATRIBUTO } from '../textos'
import { buscar, daRef, equipamentoDoItem, itensDaFicha, type Catalogo } from './catalogo'
import type { Numeros } from './numeros'

/**
 * O que a ficha mostra de um registro com `ref` (prompt 7): nome, peso, nível, concentração,
 * dano e descrição vêm do catálogo na hora; os campos gravados são só a reserva (catálogo ainda
 * carregando ou registro que não existe mais). Registro sem `ref` continua como está gravado.
 */

export interface Leitura<T extends TipoDoConteudo> {
  registro: RegistroDoConteudo<T> | null
  /** A API respondeu que a ref não existe (nem no 2024, quando é Legacy). */
  naoEncontrado: boolean
}

/** O registro de uma ref da ficha e se ela não existe no catálogo. */
export function lerRef<T extends TipoDoConteudo>(
  cat: Catalogo | undefined,
  ref: Ref | undefined,
  tipo: T,
): Leitura<T> {
  if (!cat || !ref || ref.type !== tipo) return { registro: null, naoEncontrado: false }
  const registro = daRef(cat, ref, tipo)
  if (registro) return { registro, naoEncontrado: false }
  const respondida = (r: Ref) => cat.has(textoDaRef(r))
  return {
    registro: null,
    naoEncontrado:
      respondida(ref) && (ref.origin !== 'legacy' || respondida({ ...ref, origin: '2024' })),
  }
}

/** O dano (ou a cura) que a magia rola no nível dela, se houver ("1d10", "3d6"). */
export function danoDaMagia(m: RegistroDoConteudo<'spell'>) {
  const nivel = String(Math.max(1, m.data.level))
  const d = m.data.damage?.[0] as
    { bySlotLevel?: Record<string, string>; byCharacterLevel?: Record<string, string> } | undefined
  const h = m.data.healing as { bySlotLevel?: Record<string, string> } | undefined
  return d?.byCharacterLevel?.['1'] ?? d?.bySlotLevel?.[nivel] ?? h?.bySlotLevel?.[nivel] ?? ''
}

/** A magia como a ficha mostra: com `ref`, nome, nível, concentração e dano do catálogo. */
export function magiaNaFicha(m: Magia, cat: Catalogo | undefined): Magia {
  const { registro } = lerRef(cat, m.ref, 'spell')
  if (!registro) return m
  return {
    ...m,
    name: registro.name,
    level: registro.data.level,
    concentration: registro.data.concentration,
    damage: danoDaMagia(registro),
  }
}

/**
 * O peso de uma unidade do item, em kg. Equipamento vendido em pacote (Flechas, 20 por 0,5 kg)
 * conta por unidade; item mágico pesa o da base (armadura, arma), quando ela é conhecida.
 */
export function pesoDoItem(item: ItemDoInventario, cat: Catalogo | undefined): number {
  const comum = lerRef(cat, item.ref, 'equipment').registro
  if (comum) return (comum.data.weightKg ?? 0) / Math.max(1, comum.data.quantity ?? 1)
  if (cat && lerRef(cat, item.ref, 'magicItem').registro) {
    const base = equipamentoDoItem(cat, item)
    if (base) return (base.data.weightKg ?? 0) / Math.max(1, base.data.quantity ?? 1)
  }
  return item.weight
}

/** O nome do item como a ficha mostra (do catálogo, quando há `ref`). */
export function nomeDoItem(item: ItemDoInventario, cat: Catalogo | undefined) {
  return (
    lerRef(cat, item.ref, 'equipment').registro?.name ??
    lerRef(cat, item.ref, 'magicItem').registro?.name ??
    item.name
  )
}

/** Carga: soma de quantidade × peso de tudo no inventário, com o peso do catálogo. */
export const cargaDaFicha = (d: DadosDnd2024, cat: Catalogo | undefined) =>
  itensDaFicha(d).reduce((t, i) => t + i.qty * pesoDoItem(i, cat), 0)

const NOME_DA_CHAVE_DE_CARACTERISTICA: Record<string, string> = {
  fightingStyle: 'Estilo de Luta',
}

interface PreRequisitosDoTalento {
  level?: number
  abilities?: Partial<Record<(typeof ATRIBUTOS)[number], number>>
  anyAbility?: boolean
  featureKey?: string
  spellcasting?: boolean
}

/** A ficha tem uma característica de classe ou subclasse com essa `featureKey`. */
function temCaracteristica(d: DadosDnd2024, cat: Catalogo, chave: string) {
  return d.identity.classes.some((c) => {
    const donos = [daRef(cat, c.ref, 'class'), daRef(cat, c.subclassRef, 'subclass')]
    return donos.some((dono) =>
      dono?.data.progression
        .filter((p) => p.level <= c.level)
        .some((p) =>
          p.features.some(
            (slug) => buscar(cat, 'feature', slug, dono.origin)?.data.featureKey === chave,
          ),
        ),
    )
  })
}

/**
 * Os pré-requisitos do talento que a ficha não cumpre ("nível 4", "FOR 13 ou DES 13"), ou null.
 * O texto livre (`prerequisites.text`) não é conferido. Nada é bloqueado: é só o aviso.
 */
export function preRequisitoNaoCumprido(
  talento: RegistroDoConteudo<'feat'>,
  d: DadosDnd2024,
  n: Numeros,
  cat: Catalogo | undefined,
): string | null {
  const pre = talento.data.prerequisites as PreRequisitosDoTalento | undefined
  if (!pre) return null
  const faltam: string[] = []
  if (pre.level && n.nivel < pre.level) faltam.push(`nível ${pre.level}`)
  const atributos = ATRIBUTOS.filter((a) => pre.abilities?.[a] !== undefined)
  if (atributos.length) {
    const cumpre = (a: (typeof ATRIBUTOS)[number]) =>
      n.atributos[a].valor.valor >= (pre.abilities?.[a] ?? 0)
    const ok = pre.anyAbility ? atributos.some(cumpre) : atributos.every(cumpre)
    if (!ok)
      faltam.push(
        atributos
          .filter((a) => pre.anyAbility || !cumpre(a))
          .map((a) => `${NOME_DO_ATRIBUTO[a].sigla} ${pre.abilities?.[a]}`)
          .join(pre.anyAbility ? ' ou ' : ', '),
      )
  }
  if (pre.featureKey && !(cat && temCaracteristica(d, cat, pre.featureKey)))
    faltam.push(NOME_DA_CHAVE_DE_CARACTERISTICA[pre.featureKey] ?? pre.featureKey)
  if (pre.spellcasting) {
    const conjura =
      (cat && d.identity.classes.some((c) => daRef(cat, c.ref, 'class')?.data.spellcasting)) ||
      d.spellcasting.spells.some((m) => magiaNaFicha(m, cat).level > 0)
    if (!conjura) faltam.push('conjurar magias')
  }
  return faltam.length ? `pré-requisito não cumprido: ${faltam.join(', ')}` : null
}
