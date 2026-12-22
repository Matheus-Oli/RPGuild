import { useEffect } from 'react'
import { Bloco } from '../../dnd2024/criacao/componentes'
import { Peculiaridade, PoderZero } from '../cards/Atlas'
import { Tecnosferas } from '../cards/Tecnosferas'
import { niveisNasClasses } from '../niveis'
import {
  mnemosferasIniciais,
  niveisNasMnemosferas,
  perfilDoModo,
  temMnemosferas,
} from '../techno/tecnosferas'
import type { PropsDoPasso } from './passos'

/**
 * O passo dos Atlas: só aparece com Peculiaridades, Poderes Zero ou Tecnosferas ligados na mesa. Usa os cards da
 * ficha sobre o rascunho. Com Tecnosferas, a ficha recebe o perfil do modo da mesa (+5 HP e MP e marciais, conforme
 * o modo) e as mnemosferas iniciais (Atlas Techno Fantasy, p. 134 e 140).
 */
export function PassoAtlas({
  estado: e,
  mudarDados,
  quirks,
  poderesZero,
  modoDeTecnosferas,
}: PropsDoPasso) {
  const d = e.dados
  const perfil = perfilDoModo(modoDeTecnosferas)
  useEffect(() => {
    if (modoDeTecnosferas !== 'off' && d.technospheres.profile !== perfil)
      mudarDados({ technospheres: { profile: perfil } })
  }, [modoDeTecnosferas, perfil, d.technospheres.profile, mudarDados])
  const mnemo = temMnemosferas(modoDeTecnosferas)
  const livres = d.level + 1 - niveisNasClasses(d) - niveisNasMnemosferas(d)
  return (
    <>
      {quirks && (
        <Bloco titulo="Peculiaridade (opcional)">
          <Peculiaridade />
        </Bloco>
      )}
      {poderesZero && (
        <Bloco titulo="Poder Zero">
          <PoderZero />
        </Bloco>
      )}
      {modoDeTecnosferas !== 'off' && (
        <Bloco titulo="Tecnosferas">
          {mnemo && (
            <p className="fx-pq">
              Com Tecnosferas o personagem tem três classes inatas e recebe{' '}
              {mnemosferasIniciais(d.level) > 1
                ? `${mnemosferasIniciais(d.level)} mnemosferas iniciais (uma de 1° nível e as outras de nível 0)`
                : 'uma mnemosfera inicial de 1° nível'}
              , de uma classe da lista. Os níveis acima das classes inatas vão para as mnemosferas
              {livres > 0 ? ` (faltam ${livres})` : ''}. Atlas Techno Fantasy, p. 134 e 140.
            </p>
          )}
          <Tecnosferas />
        </Bloco>
      )}
    </>
  )
}
