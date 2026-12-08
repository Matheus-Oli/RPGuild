import { NOME_DO_ATRIBUTO } from '../textos'
import { Bloco, EscolhasDoPasso } from './componentes'
import type { PropsDoPasso } from './passos'

/**
 * Passo 6 (só para quem conjura): truques e magias preparadas do nível 1 pela tabela da classe,
 * da lista da classe. Mago: 6 magias de nível 1 no grimório + 3 truques, e prepara 4 do grimório.
 */
export function PassoMagias(p: PropsDoPasso) {
  const classe = p.regs.classe
  const conjuracao = classe?.data.spellcasting
  const mago = conjuracao?.preparation === 'spellbook'
  return (
    <Bloco titulo={`Magias de ${classe?.name ?? 'classe'}`}>
      {conjuracao && (
        <p className="fx-pq">
          Atributo de conjuração: {NOME_DO_ATRIBUTO[conjuracao.ability].nome}.{' '}
          {mago
            ? 'Escolha os truques e as 6 magias do grimório; depois, as que ficam preparadas saem do grimório.'
            : 'Escolha os truques e as magias preparadas da lista da classe.'}
        </p>
      )}
      <EscolhasDoPasso p={p} passo="magias" />
    </Bloco>
  )
}
