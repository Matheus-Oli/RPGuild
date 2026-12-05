import { useId } from 'react'
import { BANDEJAS, useCorDaBandeja } from './bandejaDeDados'
import { cn } from '@/lib/utils'

/**
 * A cor da bandeja: a original e as seis cores, cada uma com a miniatura. Rádios de verdade, então
 * as setas do teclado trocam a cor. Só a própria pessoa vê a sua. Usado na bandeja da mesa e no Perfil.
 */
export function EscolhaDaCorDaBandeja({ className }: { className?: string }) {
  const nome = useId()
  const { escolhida, escolher } = useCorDaBandeja()

  return (
    <fieldset className={cn('cd-escolha', className)}>
      <legend className="sr-only">Cor da bandeja</legend>
      <div className="cd-paleta">
        {BANDEJAS.map((b) => (
          <label key={b.valor ?? 'original'} className="cd-opcao" title={b.nome}>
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
              height={200}
              loading="lazy"
              draggable={false}
              className="cd-mini"
            />
            <span className="cd-nome">{b.nome}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
