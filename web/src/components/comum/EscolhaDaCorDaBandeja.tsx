import { useId } from 'react'
import { BANDEJAS_POR_FORMATO, useCorDaBandeja } from './bandejaDeDados'
import { cn } from '@/lib/utils'

/**
 * A bandeja: as cores de cada formato (hexágono e estrela), cada uma com a miniatura. Rádios de verdade, então
 * as setas do teclado trocam a cor. Só a própria pessoa vê a sua. Usado na bandeja da mesa e no Perfil.
 */
export function EscolhaDaCorDaBandeja({ className }: { className?: string }) {
  const nome = useId()
  const { escolhida, escolher } = useCorDaBandeja()

  return (
    <fieldset className={cn('cd-escolha', className)}>
      <legend className="sr-only">Bandeja</legend>
      {BANDEJAS_POR_FORMATO.map(({ formato, bandejas }) => (
        <div key={formato.id} role="group" aria-label={formato.nome} className="cd-paleta">
          {bandejas.map((b) => (
            <label key={b.valor} className="cd-opcao" title={`${formato.nome}: ${b.nome}`}>
              <input
                type="radio"
                name={nome}
                className="sr-only"
                checked={escolhida.valor === b.valor}
                onChange={() => escolher(b.valor)}
              />
              <img
                src={b.mini}
                alt=""
                width={240}
                height={Math.round((240 * formato.altura) / formato.largura)}
                loading="lazy"
                draggable={false}
                className="cd-mini"
              />
              <span className="cd-nome">{b.nome}</span>
            </label>
          ))}
        </div>
      ))}
    </fieldset>
  )
}
