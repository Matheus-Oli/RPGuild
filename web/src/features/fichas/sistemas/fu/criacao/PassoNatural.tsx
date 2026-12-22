import { rolarSemFicha } from '@/lib/api/rolagens'
import { novoId } from '../../../componentes/edicao'
import { BotaoDeRolar } from '../../coc/criacao/PassoCaracteristicas'
import { Bloco } from '../../dnd2024/criacao/componentes'
import { Acampamento } from '../cards/Acampamento'
import { Natural } from '../cards/Natural'
import { slTotal } from '../motor'
import { saborDoD6 } from '../natural/iguarias'
import type { PropsDoPasso } from './passos'

/** Os ingredientes que o Gourmet começa tendo (Cooking, livro p. 149): dez, de sabores aleatórios. */
export const INGREDIENTES_INICIAIS = 10

/**
 * O passo do Atlas Natural Fantasy: só aparece com Floralist, Gourmet ou Merchant no rascunho, ou com
 * a regra das Atividades de Acampamento. Usa os próprios cards da ficha (Jardim, Receitas, Comércio e
 * Acampamento) sobre o rascunho; o Gourmet recebe os 10 ingredientes com os sabores rolados no
 * servidor.
 */
export function PassoNatural({
  estado: e,
  mudarDados,
  campanhaId,
  regraDeAcampamento,
}: PropsDoPasso) {
  const d = e.dados
  const cozinha = slTotal(d, 'cooking') > 0
  const receber = async () => {
    const r = await rolarSemFicha(
      campanhaId,
      `${INGREDIENTES_INICIAIS}d6`,
      'Sabores dos 10 ingredientes iniciais (Gourmet)',
    )
    const valores = (r.results.find((t) => t.dice?.length)?.dice ?? []).map((x) => x.value)
    if (valores.length !== INGREDIENTES_INICIAIS)
      throw new Error('A rolagem não voltou com os dez dados.')
    mudarDados({
      recipes: {
        ingredients: valores.map((v, i) => ({
          id: novoId(),
          name: `Ingrediente ${i + 1}`,
          flavor: saborDoD6(v),
        })),
      },
    })
  }
  return (
    <>
      {cozinha && (
        <Bloco titulo="Ingredientes iniciais (Gourmet)">
          <p className="fx-pq">
            Com Culinária, o personagem pode começar com {INGREDIENTES_INICIAIS} ingredientes de
            sabores aleatórios (d6: 1 amargo, 2 salgado, 3 azedo, 4 doce, 5 umami; 6 à escolha,
            trocado na lista).
          </p>
          {d.recipes.ingredients.length === 0 ? (
            <BotaoDeRolar rotulo="Rolar os sabores" rolar={receber} />
          ) : (
            <p className="fx-pq">{d.recipes.ingredients.length} ingredientes na ficha.</p>
          )}
        </Bloco>
      )}
      <Bloco titulo="Classes do Atlas Natural Fantasy">
        <Natural />
      </Bloco>
      {regraDeAcampamento && (
        <Bloco titulo="Atividades de Acampamento">
          <Acampamento />
        </Bloco>
      )}
    </>
  )
}
