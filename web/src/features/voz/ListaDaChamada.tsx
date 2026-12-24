import { cn } from '@/lib/utils'
import type { Participante } from '@/lib/api/chamada'
import { AvatarNaChamada } from './AvatarNaChamada'
import { useCoresDaChamada } from './cores'
import { useChamada } from './estado'

/** Quem está na chamada, um embaixo do outro: apagado em silêncio, aceso enquanto fala. */
export function ListaDaChamada() {
  const { status, campanha, participantes } = useChamada()
  const cores = useCoresDaChamada(campanha?.id, participantes)
  if (status === 'entrando')
    return (
      <span className="voz-nome" role="status">
        Entrando na chamada…
      </span>
    )
  return (
    <ul className={cn('voz-lista', participantes.length > 4 && 'muitos')}>
      {participantes.map((p) => (
        <Pessoa key={p.peerId} pessoa={p} cor={cores[p.userId]} />
      ))}
    </ul>
  )
}

function Pessoa({ pessoa, cor }: { pessoa: Participante; cor: string }) {
  const falando = useChamada((s) => s.falando.has(pessoa.peerId))
  return (
    <li className={cn('voz-pessoa', falando && 'falando')}>
      <AvatarNaChamada pessoa={pessoa} cor={cor} />
      <span className="voz-nome voz-corta">{pessoa.name}</span>
    </li>
  )
}
