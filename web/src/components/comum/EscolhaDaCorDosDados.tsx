import { useId } from 'react'
import { CORES_PRONTAS, useCorDosDados } from '@/lib/corDosDados'
import { cn } from '@/lib/utils'
import { FotoDoDado } from './FotoDoDado'

interface EscolhaDaCorDosDadosProps {
  className?: string
  /**
   * Abre a personalização: quem ainda não montou um dado vê o "Seu dado" e cai nela. Sem isto (na
   * bandeja da mesa), o "Seu dado" só aparece para quem já tem um.
   */
  onPersonalizar?: () => void
}

/**
 * O dado 3D de cada pessoa: os prontos e o "Seu dado", o último que ela personalizou. Rádios de
 * verdade, então as setas do teclado trocam a escolha. Quem está na mesa vê (fica na conta, `PUT
 * /api/me/preferences`). Usado na bandeja da mesa e no Perfil.
 */
export function EscolhaDaCorDosDados({ className, onPersonalizar }: EscolhaDaCorDosDadosProps) {
  const nome = useId()
  const { escolha, escolher, meuDado, temDadoGuardado } = useCorDosDados()

  return (
    <fieldset className={cn('cd-escolha', className)}>
      <legend className="sr-only">Dado</legend>
      <div className="cd-paleta">
        {CORES_PRONTAS.map((c) => (
          <label key={c.id} className="cd-opcao" title={c.nome}>
            <input
              type="radio"
              name={nome}
              className="sr-only"
              checked={escolha.tipo === 'pronta' && escolha.id === c.id}
              onChange={() => escolher({ tipo: 'pronta', id: c.id })}
            />
            <FotoDoDado escolha={{ tipo: 'pronta', id: c.id }} />
            <span className="cd-nome">{c.nome}</span>
          </label>
        ))}
        {(temDadoGuardado || onPersonalizar) && (
          <label className="cd-opcao" title="Seu dado">
            <input
              type="radio"
              name={nome}
              className="sr-only"
              checked={escolha.tipo === 'livre'}
              onChange={() => (temDadoGuardado ? escolher(meuDado) : onPersonalizar?.())}
            />
            <FotoDoDado escolha={meuDado} />
            <span className="cd-nome">Seu dado</span>
          </label>
        )}
      </div>
    </fieldset>
  )
}
