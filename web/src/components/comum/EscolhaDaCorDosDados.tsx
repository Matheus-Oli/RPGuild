import { Plus } from 'lucide-react'
import { useId } from 'react'
import {
  CORES_PRONTAS,
  nomeDoSalvo,
  textoDaEscolha,
  useCorDosDados,
  type EscolhaDaCor,
} from '@/lib/corDosDados'
import { cn } from '@/lib/utils'
import { FotoDoDado } from './FotoDoDado'

interface EscolhaDaCorDosDadosProps {
  className?: string
  /** Mostra o "Novo dado", que abre a personalização (só no Perfil, e só se ainda couber um). */
  onNovo?: () => void
}

/**
 * O dado 3D de cada pessoa: os prontos e os que ela personalizou. Rádios de verdade, então as setas
 * do teclado trocam a escolha. Quem está na mesa vê (fica na conta, `PUT /api/me/preferences`).
 * Usado na bandeja da mesa e no Perfil.
 */
export function EscolhaDaCorDosDados({ className, onNovo }: EscolhaDaCorDosDadosProps) {
  const nome = useId()
  const { escolha, escolher, salvos } = useCorDosDados()
  const emUso = textoDaEscolha(escolha)
  // Com a lista cheia, o dado copiado de alguém vale mas não é guardado: aparece enquanto está em uso.
  const meus =
    escolha.tipo === 'livre' && !salvos.some((d) => textoDaEscolha(d) === emUso)
      ? [...salvos, escolha]
      : salvos

  const opcao = (dado: EscolhaDaCor, rotulo?: string) => {
    const texto = textoDaEscolha(dado)
    return (
      <label key={texto} className="cd-opcao" title={rotulo}>
        <input
          type="radio"
          name={nome}
          className="sr-only"
          checked={emUso === texto}
          onChange={() => escolher(dado)}
        />
        <FotoDoDado escolha={dado} />
        <span className="cd-nome">{rotulo}</span>
      </label>
    )
  }

  return (
    <fieldset className={cn('cd-escolha', className)}>
      <legend className="sr-only">Dado</legend>
      <div role="group" aria-label="Dados prontos" className="cd-paleta">
        {CORES_PRONTAS.map((c) => opcao({ tipo: 'pronta', id: c.id }, c.nome))}
      </div>
      {(meus.length > 0 || onNovo) && (
        <div role="group" aria-label="Seus dados" className="cd-paleta">
          {meus.map((d) => opcao(d, nomeDoSalvo(d)))}
          {onNovo && (
            <button type="button" className="cd-opcao cd-novo" onClick={onNovo}>
              <span aria-hidden="true" className="cd-foto">
                <Plus size={26} strokeWidth={1.6} />
              </span>
              <span className="cd-nome">Novo dado</span>
            </button>
          )}
        </div>
      )}
    </fieldset>
  )
}
