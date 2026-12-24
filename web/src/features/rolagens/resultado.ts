import { semValores, type Rolagem } from '@/lib/api/rolagens'
import { classeDoCheck, ehCheckFu, resultadoDoCheck, textoDoCheck } from './checkFu'
import { classeDoNivel, NOME_CURTO_DO_NIVEL, nivelDaRolagem, textoDoNivel } from './niveis'
import { naturalDaRolagem, notacaoDoDado3D } from './regras'

/**
 * O que o servidor gravou sobre o resultado, para o alerta, os históricos e o pote: o nível de
 * sucesso do Call of Cthulhu ou o Check do Fabula Ultima. Null nas outras rolagens (e sem valores).
 */
export function resultadoDaRolagem(
  r: Rolagem,
): { texto: string; curto: string; classe: string | undefined } | null {
  const nivel = nivelDaRolagem(r)
  if (nivel)
    return {
      texto: textoDoNivel(r),
      curto: NOME_CURTO_DO_NIVEL[nivel],
      classe: classeDoNivel(nivel),
    }
  if (ehCheckFu(r.check))
    return {
      texto: textoDoCheck(r.check),
      curto: r.check.weapon
        ? [resultadoDoCheck(r.check), `${r.check.weapon.total} de dano`].filter(Boolean).join(' · ')
        : r.check.spell
          ? [
              resultadoDoCheck(r.check),
              r.check.spellTargets?.length
                ? `${r.check.spellTargets.filter((a) => a.hit).length}/${r.check.spellTargets.length} atingidos`
                : '',
              r.check.spell.total != null
                ? `${r.check.spell.total} de dano`
                : `RA ${r.check.highRoll}`,
            ]
              .filter(Boolean)
              .join(' · ')
          : resultadoDoCheck(r.check) || `RA ${r.check.highRoll}`,
      classe: classeDoCheck(r.check),
    }
  return null
}

export type Momento = 'critico' | 'falha'

/**
 * A rolagem que merece um efeito na mesa: o crítico e o desastre do Call of Cthulhu, o sucesso e a
 * falha crítica do Fabula Ultima e, nas outras, o 20 e o 1 naturais. Null nas escondidas de quem vê.
 */
export function momentoDaRolagem(r: Rolagem): Momento | null {
  if (semValores(r)) return null
  const nivel = nivelDaRolagem(r)
  if (nivel) return nivel === 'critical' ? 'critico' : nivel === 'fumble' ? 'falha' : null
  if (ehCheckFu(r.check)) return r.check.critical ? 'critico' : r.check.fumble ? 'falha' : null
  const natural = naturalDaRolagem(r)
  return natural === 20 ? 'critico' : natural === 1 ? 'falha' : null
}

interface Ponto {
  x: number
  y: number
}

/**
 * De que dados o efeito sai, entre os que pararam na mesa (`onde`, na ordem da notação): o d20 que
 * tirou o 20 ou o 1; no d100 e no Check do Fabula Ultima, todos, porque o resultado é do conjunto.
 */
export function origensDoMomento(r: Rolagem, pontos: Ponto[]): Ponto[] {
  if (!pontos.length) return [{ x: 0.5, y: 0.5 }]
  if (resultadoDaRolagem(r)) return pontos
  const [tipos, valores] = (notacaoDoDado3D(r) ?? '').split('@')
  const lados = tipos
    .split('+')
    .flatMap((grupo) => Array<string>(Number.parseInt(grupo, 10)).fill(grupo.split('d')[1]))
  const natural = String(naturalDaRolagem(r))
  const qual = (valores ?? '').split(',').findIndex((v, i) => v === natural && lados[i] === '20')
  return [pontos[qual] ?? pontos[0]]
}
