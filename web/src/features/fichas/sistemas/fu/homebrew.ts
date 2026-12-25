import { z } from 'zod'
import type { Criacao, ParteDaCriacao, TipoDeCriacao } from '@/lib/api/homebrew'
import { novoId, useEdicao } from '../../componentes/edicao'
import {
  opcoesDaCampanha,
  remendoDasPartes,
  useHomebrewDaCampanha,
  useHomebrewLigado,
} from '../../homebrew'
import { classeDoCatalogo, type ClasseFu } from './classes'
import { usarClassesProprias, type ClassePropria } from './classes/proprias'
import {
  esquemaDoFeitico,
  esquemaDosNumeros,
  numerosVazios,
  type DadosFu,
  type ItemDoInventario,
} from './dados'
import type { FeiticoDaFicha } from './feiticos'
import type { HeroicaDoPersonagem } from './niveis'
import { useFu } from './useFu'

/**
 * As criações do mestre (homebrew) no Fabula Ultima. O equipamento, o feitiço e o poder heroico viram
 * os itens "livres" que a ficha já tem; a classe vira uma classe do catálogo (`classes/proprias.ts`).
 */

const texto = z.string().catch('')

export const EQUIPAMENTOS = ['weapon', 'armor', 'shield', 'accessory'] as const
export type TipoDeEquipamento = (typeof EQUIPAMENTOS)[number]

export const esquemaDoEquipamento = z.object({
  cost: z.number().int().min(0).max(99999999).catch(0),
  notes: texto,
  stats: esquemaDosNumeros,
})

export const esquemaDoFeiticoDoMestre = esquemaDoFeitico.omit({
  id: true,
  catalog: true,
  className: true,
  name: true,
})

export const esquemaDaHeroica = z.object({ notes: texto })

const tipoDeItem = (c: Criacao) => EQUIPAMENTOS.find((t) => t === c.type) ?? 'accessory'

export const itemDaCriacao = (c: Criacao): ItemDoInventario => {
  const { cost, notes, stats } = esquemaDoEquipamento.parse(c.data)
  return {
    id: novoId(),
    catalog: null,
    kind: tipoDeItem(c),
    name: c.name,
    cost,
    qualities: '',
    notes,
    stats: { ...numerosVazios(), ...stats },
    rare: null,
    custom: null,
  }
}

const feiticoDaCriacao = (c: Criacao): FeiticoDaFicha => ({
  ...esquemaDoFeiticoDoMestre.parse(c.data),
  id: novoId(),
  catalog: null,
  className: '',
  name: c.name,
})

export const heroicaDaCriacao = (c: Criacao): HeroicaDoPersonagem => ({
  id: novoId(),
  catalog: null,
  name: c.name,
  notes: esquemaDaHeroica.parse(c.data).notes,
})

/** O que a criação põe na ficha, ao adicionar e ao "Dar para…" (a classe só entra na própria ficha). */
export function partesDaCriacao(c: Criacao): ParteDaCriacao[] {
  if (c.type === 'spell') return [{ list: 'spells', data: feiticoDaCriacao(c) }]
  if (c.type === 'heroic') return [{ list: 'heroicSkills', data: heroicaDaCriacao(c) }]
  if (c.type === 'class') return []
  return [{ list: 'inventory.items', data: itemDaCriacao(c) }]
}

/** As criações da campanha para as listas "Adicionar…" da ficha aberta. */
export function useDaCampanha(...tipos: TipoDeCriacao[]) {
  const { ficha, mudarDados } = useFu()
  const editavel = useEdicao()
  const lista = useHomebrewDaCampanha(ficha.campaignId, ...tipos)
  const criacoes = editavel ? lista : []
  const achar = (id: string) => criacoes.find((c) => c.id === id)
  return {
    criacoes,
    opcoes: opcoesDaCampanha(criacoes),
    achar,
    /** Põe a criação na ficha; false se o id não é de uma. */
    adicionar: (id: string) => {
      const c = achar(id)
      if (c) mudarDados((d) => remendoDasPartes(d, partesDaCriacao(c)))
      return !!c
    },
  }
}

// ---- Classes ----

function classeDaCriacao(c: Criacao): ClassePropria | null {
  const { slug, ...data } = c.data
  return typeof slug === 'string' && slug ? { slug, name: c.name, data } : null
}

export interface ClasseDaCampanha {
  classe: ClasseFu
  escondida: boolean
  /** O personagem já tem uma com este nome (o slug muda a cada edição do mestre). */
  jaTem: boolean
}

/** As classes criadas pelo mestre, prontas para o personagem (null: a campanha não usa homebrew). */
export function useClassesDaCampanha(d: DadosFu, campanhaId: string): ClasseDaCampanha[] | null {
  const ligado = useHomebrewLigado(campanhaId)
  const criacoes = useHomebrewDaCampanha(campanhaId, 'class')
  if (!ligado) return null
  return criacoes.flatMap((c) => {
    const copia = classeDaCriacao(c)
    if (!copia) return []
    usarClassesProprias([copia])
    const classe = classeDoCatalogo(copia.slug)
    return classe
      ? [{ classe, escondida: !c.visible, jaTem: d.classes.some((x) => x.name === c.name) }]
      : []
  })
}
