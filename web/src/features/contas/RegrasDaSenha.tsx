import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { REGRAS_DA_SENHA } from './regras'

/** "Requisitos da senha": cada regra fica azul com o ✓ quando a senha nova a cumpre. */
export function RegrasDaSenha({ senha, className }: { senha: string; className?: string }) {
  return (
    <ul
      aria-label="Requisitos da senha"
      className={cn(
        'm-0 grid list-none grid-cols-1 gap-x-4 gap-y-1.5 rounded-[12px] bg-[rgb(var(--papiro-escuro-rgb)/0.3)] px-4 py-3.5 text-[15px] leading-5 sm:grid-cols-2',
        className,
      )}
    >
      {REGRAS_DA_SENHA.map((regra) => {
        const ok = regra.ok(senha)
        return (
          <li
            key={regra.id}
            className={cn(
              'flex items-center gap-2',
              ok ? 'text-azul-escuro' : 'text-muted-foreground',
            )}
          >
            {ok ? (
              <Check aria-hidden="true" size={14} strokeWidth={2.6} className="flex-none" />
            ) : (
              <span
                aria-hidden="true"
                className="flex size-3.5 flex-none items-center justify-center"
              >
                <span className="size-[5px] rounded-full bg-current" />
              </span>
            )}
            <span>
              {regra.texto}
              <span className="sr-only">{ok ? ' (cumprido)' : ' (falta)'}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
