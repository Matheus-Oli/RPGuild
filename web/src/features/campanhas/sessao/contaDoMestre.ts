import type { Ficha } from '@/lib/api/fichas'
import { lerDados as lerCoc } from '@/features/fichas/sistemas/coc/dados'
import { curar as curarCoc, sofrerDano as danoCoc } from '@/features/fichas/sistemas/coc/regras'
import { lerDados as lerDnd } from '@/features/fichas/sistemas/dnd2024/dados'
import { cdDaConcentracao } from '@/features/fichas/sistemas/dnd2024/uso/regras'
import { lerDados as lerFu } from '@/features/fichas/sistemas/fu/dados'
import { perder, recuperar } from '@/features/fichas/sistemas/fu/regras'

export interface ContaDoMestre {
  data: Record<string, unknown>
  /** O que a regra pede depois do dano, para o mestre avisar a mesa. */
  lembrete?: string
}

/**
 * Curar ou causar dano sem abrir a ficha, pelas mesmas regras dela. Na ficha de um jogador, a API só
 * deixa o mestre mudar os pontos (`CamposDoMestre`): o resto (lesão grave, testes contra a morte)
 * vira lembrete. No NPC, que é do mestre, vai tudo.
 */
export function contaDoMestre(
  ficha: Ficha,
  sistema: string,
  tipo: 'curar' | 'dano',
  pontos: number,
  pvMaximo: number,
): ContaDoMestre | null {
  if (sistema === 'dnd2024') {
    const d = lerDnd(ficha.data)
    if (tipo === 'curar') {
      const current = Math.min(Math.max(pvMaximo, d.hp.current), d.hp.current + pontos)
      const levantou = d.hp.current === 0 && current > 0
      return {
        data: {
          hp: { current },
          ...(levantou && ficha.canEdit ? { deathSaves: { successes: 0, failures: 0 } } : {}),
        },
      }
    }
    // Os PV temporários absorvem primeiro.
    const doTemp = Math.min(d.hp.temp, pontos)
    const current = Math.max(0, d.hp.current - (pontos - doTemp))
    return {
      data: { hp: { temp: d.hp.temp - doTemp, current } },
      lembrete:
        d.concentration && current > 0
          ? `${ficha.name} está concentrando: salvaguarda de CON, CD ${cdDaConcentracao(pontos)}.`
          : undefined,
    }
  }
  if (sistema === 'coc') {
    const d = lerCoc(ficha.data)
    if (tipo === 'curar') return { data: soOsPontos(curarCoc(d, pontos), ficha) }
    const { remendo, grave, morreu, morrendo } = danoCoc(d, pontos)
    const oQueHouve = morreu
      ? 'o dano passou do PV máximo (morte)'
      : morrendo
        ? 'está morrendo'
        : grave
          ? 'sofreu uma lesão grave'
          : ''
    return {
      data: soOsPontos(remendo, ficha),
      lembrete: oQueHouve
        ? `${ficha.name}: ${oQueHouve}.${ficha.canEdit ? '' : ' Quem joga marca na ficha.'}`
        : undefined,
    }
  }
  if (sistema === 'fu') {
    const d = lerFu(ficha.data)
    const remendo = tipo === 'curar' ? recuperar(d, 'hp', pontos) : perder(d, 'hp', pontos)
    return { data: soOsPontos(remendo, ficha) }
  }
  return null
}

const soOsPontos = (remendo: object, ficha: Ficha): Record<string, unknown> => {
  const tudo = remendo as Record<string, unknown>
  return ficha.canEdit ? tudo : { hp: tudo.hp }
}
