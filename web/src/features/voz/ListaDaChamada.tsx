import { cn } from '@/lib/utils'
import type { Participante } from '@/lib/api/chamada'
import { AvatarNaChamada } from './AvatarNaChamada'
import { useChamada } from './estado'

/** Quem está na chamada, um embaixo do outro: apagado em silêncio, aceso enquanto fala. */
export function ListaDaChamada() {
  const { status, participantes } = useChamada()
  if (status === 'entrando')
    return (
      <span className="voz-nome" role="status">
        Entrando na chamada…
      </span>
    )
  return (
    <ul className={cn('voz-lista', participantes.length > 4 && 'muitos')}>
      {participantes.map((p) => (
        <Pessoa key={p.peerId} pessoa={p} />
      ))}
    </ul>
  )
}

function Pessoa({ pessoa }: { pessoa: Participante }) {
  const falando = useChamada((s) => s.falando.has(pessoa.peerId))
  return (
    <li className={cn('voz-pessoa', falando && 'falando')}>
      <AvatarNaChamada pessoa={pessoa} />
      <span className="voz-nome voz-corta">{pessoa.name}</span>
    </li>
  )
}
