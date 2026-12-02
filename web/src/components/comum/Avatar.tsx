import { iniciais } from '@/lib/pessoas'
import { cn } from '@/lib/utils'

interface AvatarProps {
  nome: string
  url: string | null
  className?: string
}

/** Avatar redondo de uma pessoa: a foto ou, sem foto, as iniciais do nome. */
export function Avatar({ nome, url, className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-10 flex-none items-center justify-center overflow-hidden rounded-full border bg-papiro-escuro text-sm font-semibold',
        className,
      )}
    >
      {url ? <img src={url} alt="" className="size-full object-cover" /> : iniciais(nome)}
    </span>
  )
}
