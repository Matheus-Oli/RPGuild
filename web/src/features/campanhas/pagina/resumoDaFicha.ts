import { useMemo } from 'react'
import type { Ficha } from '@/lib/api/fichas'
import { corDoPV } from '@/features/fichas/sistemas/dnd2024/calculos'
import { lerDados, type DadosDnd2024 } from '@/features/fichas/sistemas/dnd2024/dados'
import { numerosDaFicha, temRef } from '@/features/fichas/sistemas/dnd2024/motor'
import { useCatalogoDaFicha } from '@/features/fichas/sistemas/dnd2024/useCatalogoDaFicha'
import {
  lerDados as lerDadosCoc,
  type DadosCoc,
  type Estado,
} from '@/features/fichas/sistemas/coc/dados'
import { NOME_DO_ESTADO } from '@/features/fichas/sistemas/coc/textos'
import {
  corDaBarra,
  pvAtual as pvAtualCoc,
  pvMaximo as pvMaximoCoc,
  sanidadeAtual,
} from '@/features/fichas/sistemas/coc/regras'
import { lerDados as lerDadosFu } from '@/features/fichas/sistemas/fu/dados'
import {
  atualDa,
  corDaBarra as corDaBarraFu,
  emCrisis,
  maximoDa,
} from '@/features/fichas/sistemas/fu/regras'

/** O que o card do jogador mostra da ficha dele (só o mestre vê). */
export interface ResumoDaFicha {
  /** Como a ficha mostra: "Guerreiro 3 / Mago 2" (vazio sem nome de classe). */
  classe: string
  nivel: number
  pvAtual: number
  pvMaximo: number
  /** Quanto da barra de PV fica cheia (0 a 100). */
  pvPct: number
  pvCor: string
  /** A linha embaixo do nome, quando o sistema não tem classe e nível (Call of Cthulhu). */
  linha?: string
}

const lerSemErro = (ficha: Ficha | undefined): DadosDnd2024 | undefined => {
  if (!ficha) return undefined
  try {
    return lerDados(ficha.data)
  } catch {
    return undefined
  }
}

/**
 * Classe, nível e PV de uma ficha de D&D 2024, pelo mesmo motor da ficha. Null (o "—" da tela) sem
 * ficha, em outro sistema, enquanto o catálogo da ficha carrega ou se a conta falhar.
 */
export function useResumoDaFicha(ficha: Ficha | undefined, sistema: string): ResumoDaFicha | null {
  const coc = useMemo(
    () => (sistema === 'coc' && ficha ? resumoCoc(ficha) : null),
    [ficha, sistema],
  )
  const fu = useMemo(() => (sistema === 'fu' && ficha ? resumoFu(ficha) : null), [ficha, sistema])
  const dnd = useResumoDnd(ficha, sistema)
  return sistema === 'coc' ? coc : sistema === 'fu' ? fu : dnd
}

/** O estado mais grave da ficha (morto, morrendo, insanidades...), para o mestre ver de longe. */
const ESTADOS_POR_GRAVIDADE: Estado[] = [
  'dead',
  'dying',
  'permanentInsanity',
  'unconscious',
  'indefiniteInsanity',
  'temporaryInsanity',
  'majorWound',
]
const estadoMaisGrave = (d: DadosCoc) => {
  const e = ESTADOS_POR_GRAVIDADE.find((x) => d.status[x])
  return e ? NOME_DO_ESTADO[e].nome : ''
}

/** Ocupação, Sanidade, o estado mais grave e PV de uma ficha de Call of Cthulhu. */
function resumoCoc(ficha: Ficha): ResumoDaFicha | null {
  try {
    const d = lerDadosCoc(ficha.data)
    const pvMaximo = pvMaximoCoc(d)
    const pvAtual = pvAtualCoc(d)
    return {
      classe: d.identity.occupation.trim(),
      nivel: 0,
      pvAtual,
      pvMaximo,
      pvPct: pvMaximo > 0 ? Math.min(100, Math.max(0, (pvAtual / pvMaximo) * 100)) : 0,
      pvCor: corDaBarra(pvAtual, pvMaximo),
      linha: [
        d.identity.occupation.trim() || 'Investigador',
        `SAN ${sanidadeAtual(d)}`,
        estadoMaisGrave(d),
      ]
        .filter(Boolean)
        .join(' · '),
    }
  } catch {
    return null
  }
}

/** Identity, nível e HP de uma ficha de Fabula Ultima (com "Crisis" quando estiver). */
function resumoFu(ficha: Ficha): ResumoDaFicha | null {
  try {
    const d = lerDadosFu(ficha.data)
    const pvMaximo = maximoDa(d, 'hp')
    const pvAtual = atualDa(d, 'hp')
    return {
      classe: d.traits.identity.trim(),
      nivel: d.level,
      pvAtual,
      pvMaximo,
      pvPct: pvMaximo > 0 ? Math.min(100, Math.max(0, (pvAtual / pvMaximo) * 100)) : 0,
      pvCor: corDaBarraFu(pvAtual, pvMaximo),
      linha: [d.traits.identity.trim(), `Nível ${d.level}`, emCrisis(d) ? 'Crisis' : '']
        .filter(Boolean)
        .join(' · '),
    }
  } catch {
    return null
  }
}

function useResumoDnd(ficha: Ficha | undefined, sistema: string): ResumoDaFicha | null {
  const dados = useMemo(
    () => (sistema === 'dnd2024' ? lerSemErro(ficha) : undefined),
    [ficha, sistema],
  )
  const catalogo = useCatalogoDaFicha(dados)
  return useMemo(() => {
    // Com `ref`, os números provisórios (sem o catálogo) não são os da ficha: espera o catálogo.
    if (!dados || (temRef(dados) && !catalogo)) return null
    try {
      const numeros = numerosDaFicha(dados, catalogo)
      const pvMaximo = numeros.pvMaximo.valor
      const pvAtual = dados.hp.current
      return {
        classe: dados.identity.classes
          .filter((c) => c.name.trim())
          .map((c) => `${c.name.trim()} ${c.level}`)
          .join(' / '),
        nivel: numeros.nivel,
        pvAtual,
        pvMaximo,
        pvPct: pvMaximo > 0 ? Math.min(100, Math.max(0, (pvAtual / pvMaximo) * 100)) : 0,
        pvCor: corDoPV(pvAtual, pvMaximo),
      }
    } catch {
      return null
    }
  }, [dados, catalogo])
}
