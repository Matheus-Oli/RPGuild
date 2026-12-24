import { MicOff } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import type { Participante } from '@/lib/api/chamada'
import { cn } from '@/lib/utils'
import { useChamada } from './estado'

/** O avatar de quem está na chamada, na cor da pessoa: contorno enquanto fala e o microfone cortado no mudo. */
export function AvatarNaChamada({ pessoa, cor }: { pessoa: Participante; cor: string }) {
  const falando = useChamada((s) => s.falando.has(pessoa.peerId))
  const ligacao = useChamada((s) => s.ligacoes[pessoa.peerId])
  return (
    <span
      className={cn(
        'voz-avatar',
        falando && 'falando',
        ligacao && ligacao !== 'ligada' && 'esperando',
      )}
      style={{ '--cor': cor } as CSSProperties}
    >
      <Avatar nome={pessoa.name} url={pessoa.avatarUrl} className="size-8 text-xs" />
      {pessoa.muted && (
        <span className="voz-avatar-mudo">
          <MicOff aria-hidden="true" size={10} strokeWidth={2.4} />
        </span>
      )}
    </span>
  )
}
