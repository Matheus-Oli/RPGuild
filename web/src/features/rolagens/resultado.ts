import type { Rolagem } from '@/lib/api/rolagens'
import { classeDoCheck, ehCheckFu, resultadoDoCheck, textoDoCheck } from './checkFu'
import { classeDoNivel, NOME_CURTO_DO_NIVEL, nivelDaRolagem, textoDoNivel } from './niveis'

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
                : `HR ${r.check.highRoll}`,
            ]
              .filter(Boolean)
              .join(' · ')
          : resultadoDoCheck(r.check) || `HR ${r.check.highRoll}`,
      classe: classeDoCheck(r.check),
    }
  return null
}
