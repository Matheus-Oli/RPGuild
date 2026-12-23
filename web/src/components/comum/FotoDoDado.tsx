import { useEffect, useState } from 'react'
import { coresDaEscolha, type EscolhaDaCor } from '@/lib/corDosDados'
import { cn } from '@/lib/utils'
import { halo } from './acabamentoDoDado'
import { fotografarDado } from './fotoDoDado'

/** Quanto esperar a cor parar de mudar antes de tirar outra foto. */
const ESPERA_MS = 80

/**
 * A miniatura 3D de um dado. Os prontos são imagens; o personalizado é fotografado na hora
 * (`fotoDoDado.ts`), e a foto anterior fica até a nova sair. Sem WebGL, um quadrado com as cores.
 */
export function FotoDoDado({ escolha, className }: { escolha: EscolhaDaCor; className?: string }) {
  const [foto, setFoto] = useState<string | null>(null)
  const [semFoto, setSemFoto] = useState(false)
  const cores = coresDaEscolha(escolha)

  useEffect(() => {
    if (escolha.tipo === 'pronta') return
    let valendo = true
    const espera = setTimeout(() => {
      fotografarDado(coresDaEscolha(escolha)).then(
        (nova) => {
          if (valendo) setFoto(nova)
        },
        () => {
          if (valendo) setSemFoto(true)
        },
      )
    }, ESPERA_MS)
    return () => {
      valendo = false
      clearTimeout(espera)
    }
  }, [escolha])

  const src = escolha.tipo === 'pronta' ? `/img/dados/d20-${escolha.id}.webp` : foto

  if (semFoto && escolha.tipo === 'livre') {
    return (
      <span
        aria-hidden="true"
        className={cn('cd-foto cd-amostra', className)}
        style={{
          background: cores.background,
          borderColor: cores.edge,
          color: cores.foreground,
        }}
      >
        20
      </span>
    )
  }

  return (
    <span aria-hidden="true" className={cn('cd-foto', className)}>
      {src && <img src={src} alt="" draggable={false} style={{ filter: halo(cores) }} />}
    </span>
  )
}
