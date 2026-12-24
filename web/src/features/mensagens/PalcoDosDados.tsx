import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { FormatoDaBandeja } from '@/components/comum/bandejaDeDados'
import { Dados3D, type Dados3DHandle } from '@/components/comum/Dados3D'
import { registrarMesa, usePalco } from './palco'

/** Largura (px) da área dos dados em que eles têm o tamanho da bandeja da mesa. */
const LARGURA_DOS_DADOS = 278

function Mesa({ formato }: { formato: FormatoDaBandeja }) {
  const coxia = useRef<HTMLDivElement>(null)
  const dados = useRef<Dados3DHandle>(null)
  // Fora do React, para ir de uma mensagem a outra sem montar o 3D de novo.
  const [casa] = useState(() => {
    const div = document.createElement('div')
    div.className = 'ms-mesa-3d'
    return div
  })

  useEffect(() => {
    const fora = coxia.current
    if (!fora || !dados.current) return
    const recolher = () => fora.append(casa)
    recolher()
    const sair = registrarMesa(formato.id, { dados: dados.current, casa, recolher })
    return () => {
      sair()
      casa.remove()
    }
  }, [casa, formato])

  return (
    <div ref={coxia} className="ms-coxia" aria-hidden="true">
      {createPortal(
        <Dados3D
          ref={dados}
          limite={formato.contorno}
          folga={formato.folga}
          reducao={formato.reducao}
          larguraBase={LARGURA_DOS_DADOS}
          sons={false}
        />,
        casa,
      )}
    </div>
  )
}

/** As cenas 3D das rolagens do chat (`palco.ts`), montadas quando a primeira mensagem precisa. */
export default function PalcoDosDados() {
  const formatos = usePalco((p) => p.formatos)
  return formatos.map((f) => <Mesa key={f.id} formato={f} />)
}
