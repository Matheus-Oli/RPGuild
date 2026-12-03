import type { SVGProps } from 'react'
import type { Estado } from './regras'

type IconeProps = Omit<SVGProps<SVGSVGElement>, 'children'> & { tamanho?: number }

/** Na legenda o ícone vem cheio; na sessão do calendário, só o contorno. */
type IconeQueEnche = IconeProps & { cheio?: boolean }

function Svg({
  tamanho = 12,
  strokeWidth = 1.8,
  ...props
}: SVGProps<SVGSVGElement> & { tamanho?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="flex-none"
      {...props}
    />
  )
}

/** Coroa: você é o mestre. */
export function IconeMestre(props: IconeProps) {
  return (
    <Svg {...props}>
      <path d="M3 9l4.2 3.6L12 5l4.8 7.6L21 9l-1.8 9H4.8z" fill="currentColor" stroke="none" />
      <rect x="4.8" y="19.2" width="14.4" height="2" rx="1" fill="currentColor" stroke="none" />
    </Svg>
  )
}

/** Escudo com o visto: vou. */
export function IconeVou({ cheio, ...props }: IconeQueEnche) {
  return (
    <Svg strokeWidth={2} {...props}>
      <path
        d="M12 2.5l7.5 2.8v6.2c0 4.8-3.2 8.6-7.5 10.5-4.3-1.9-7.5-5.7-7.5-10.5V5.3z"
        fill={cheio ? 'currentColor' : 'none'}
        stroke={cheio ? 'none' : 'currentColor'}
      />
      <polyline
        points="8.6 12.2 11 14.6 15.6 9.6"
        stroke={cheio ? 'var(--azul-escuro)' : 'currentColor'}
        strokeWidth={2.2}
      />
    </Svg>
  )
}

/** O d20: talvez. */
export function IconeTalvez(props: IconeProps) {
  return (
    <Svg strokeWidth={1.7} {...props}>
      <path d="M12 2l8.7 5v10L12 22l-8.7-5V7z" />
      <path d="M12 6.5l4.8 8.3H7.2z" />
      <path d="M3.3 7l3.9 7.8M20.7 7l-3.9 7.8M12 22v-7.2" />
    </Svg>
  )
}

/** O convite com o lacre: sem resposta. */
export function IconeSemResposta({ cheio, ...props }: IconeQueEnche) {
  return (
    <Svg strokeWidth={1.7} {...props}>
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <polyline points="2.8 6.5 12 13 21.2 6.5" />
      <circle
        cx="12"
        cy="15.4"
        r="3"
        fill={cheio ? 'var(--vinho)' : 'currentColor'}
        stroke="none"
      />
    </Svg>
  )
}

/** O X: não vou. */
export function IconeNaoVou(props: IconeProps) {
  return (
    <Svg strokeWidth={2.5} {...props}>
      <line x1="17.5" y1="6.5" x2="6.5" y2="17.5" />
      <line x1="6.5" y1="6.5" x2="17.5" y2="17.5" />
    </Svg>
  )
}

/** As espadas cruzadas: conflito de horário. */
export function IconeConflito(props: IconeProps) {
  return (
    <Svg strokeWidth={1.8} {...props}>
      <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5" />
      <line x1="13" y1="19" x2="19" y2="13" />
      <line x1="16" y1="16" x2="20" y2="20" />
      <line x1="19" y1="21" x2="21" y2="19" />
      <polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5" />
      <line x1="5" y1="14" x2="9" y2="18" />
      <line x1="7" y1="17" x2="4" y2="20" />
      <line x1="3" y1="19" x2="5" y2="21" />
    </Svg>
  )
}

/** O ícone do estado (mestre ou a resposta). */
export function IconeDoEstado({ estado, cheio, ...props }: IconeQueEnche & { estado: Estado }) {
  switch (estado) {
    case 'mestre':
      return <IconeMestre {...props} />
    case 'going':
      return <IconeVou cheio={cheio} {...props} />
    case 'maybe':
      return <IconeTalvez {...props} />
    case 'pending':
      return <IconeSemResposta cheio={cheio} {...props} />
    case 'not_going':
      return <IconeNaoVou {...props} />
  }
}
