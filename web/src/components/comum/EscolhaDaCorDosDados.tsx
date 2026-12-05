import { useId } from 'react'
import { CORES_PRONTAS, coresDaEscolha, useCorDosDados, type CoresDoDado } from '@/lib/corDosDados'
import { cn } from '@/lib/utils'

/** Uma amostra do dado: o corpo, a aresta e o número na cor dele. */
function Amostra({ cores, className }: { cores: CoresDoDado; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('cd-amostra', className)}
      style={{
        background: cores.background,
        borderColor: cores.edge,
        color: cores.foreground,
        textShadow: `0 0 2px ${cores.outline}`,
      }}
    >
      20
    </span>
  )
}

/**
 * A cor dos dados 3D: os conjuntos prontos e "Personalizada" (o corpo na cor escolhida; os números
 * contrastam sozinhos). Rádios de verdade, então as setas do teclado trocam a cor. Só a própria
 * pessoa vê a sua (fica na conta, `PUT /api/me/preferences`). Usado na bandeja da mesa e no Perfil.
 */
export function EscolhaDaCorDosDados({ className }: { className?: string }) {
  const nome = useId()
  const { escolha, escolher } = useCorDosDados()
  const livre = escolha.tipo === 'livre' ? escolha.cor : '#8a5a2b'

  return (
    <fieldset className={cn('cd-escolha', className)}>
      <legend className="sr-only">Cor dos dados</legend>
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
            <Amostra cores={c} />
            <span className="cd-nome">{c.nome}</span>
          </label>
        ))}
        <label className="cd-opcao" title="Personalizada">
          <input
            type="radio"
            name={nome}
            className="sr-only"
            checked={escolha.tipo === 'livre'}
            onChange={() => escolher({ tipo: 'livre', cor: livre })}
          />
          <Amostra cores={coresDaEscolha({ tipo: 'livre', cor: livre })} className="cd-livre" />
          <span className="cd-nome">Personalizada</span>
        </label>
      </div>
      {escolha.tipo === 'livre' && (
        <label className="cd-seletor">
          <span>Cor do dado</span>
          <input
            type="color"
            value={escolha.cor}
            onChange={(e) => escolher({ tipo: 'livre', cor: e.target.value })}
          />
        </label>
      )}
    </fieldset>
  )
}
