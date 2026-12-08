import { useMemo } from 'react'
import type { Ficha } from '@/lib/api/fichas'
import { corDoPV } from '@/features/fichas/sistemas/dnd2024/calculos'
import { lerDados, type DadosDnd2024 } from '@/features/fichas/sistemas/dnd2024/dados'
import { numerosDaFicha, temRef } from '@/features/fichas/sistemas/dnd2024/motor'
import { useCatalogoDaFicha } from '@/features/fichas/sistemas/dnd2024/useCatalogoDaFicha'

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
