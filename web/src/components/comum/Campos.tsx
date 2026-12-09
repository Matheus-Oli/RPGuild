import { AlertTriangle, Check, Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Tom = 'neutro' | 'ok' | 'erro'

const COR_DO_TOM: Record<Tom, string> = {
  neutro: 'text-muted-foreground',
  ok: 'text-azul-escuro',
  erro: 'text-vinho',
}

interface CampoProps {
  id: string
  rotulo: string
  /** Erro do campo (validação ou API); tem prioridade sobre a `mensagem`. */
  erro?: string
  /** Texto de apoio abaixo da entrada (dica, status do nick...). */
  mensagem?: ReactNode
  tom?: Tom
  /** Ao lado do rótulo, à direita (link "Esqueci minha senha", contador...). */
  extra?: ReactNode
  children: ReactNode
}

/** Rótulo, entrada e a mensagem abaixo, como nos formulários do protótipo. */
export function Campo({ id, rotulo, erro, mensagem, tom = 'neutro', extra, children }: CampoProps) {
  const texto = erro ?? mensagem
  const tomFinal = erro ? 'erro' : tom
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {extra ? (
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={id} className="font-semibold">
            {rotulo}
          </label>
          {extra}
        </div>
      ) : (
        <label htmlFor={id} className="font-semibold">
          {rotulo}
        </label>
      )}
      {children}
      {texto && (
        <span
          id={`${id}-msg`}
          aria-live="polite"
          className={cn('flex items-center gap-1.5 text-[15px] leading-5', COR_DO_TOM[tomFinal])}
        >
          {texto}
        </span>
      )}
    </div>
  )
}

type EntradaProps = ComponentProps<'input'> & { invalido?: boolean }

/** Entrada de texto do protótipo (papiro, borda de tinta, raio de 10px). */
export function Entrada({ className, invalido, ...props }: EntradaProps) {
  return (
    <input
      aria-invalid={invalido || undefined}
      aria-describedby={props.id ? `${props.id}-msg` : undefined}
      className={cn(
        'entrada box-border h-11 w-full rounded-[10px] border border-[rgb(var(--tinta-rgb)/0.55)] bg-papiro px-3.5 font-[inherit] text-[length:inherit] text-tinta',
        invalido && 'border-vinho',
        className,
      )}
      {...props}
    />
  )
}

type AreaDeTextoProps = ComponentProps<'textarea'> & { invalido?: boolean }

/** Caixa de texto de várias linhas, no mesmo visual da entrada. */
export function AreaDeTexto({ className, invalido, ...props }: AreaDeTextoProps) {
  return (
    <textarea
      aria-invalid={invalido || undefined}
      aria-describedby={props.id ? `${props.id}-msg` : undefined}
      className={cn(
        'entrada box-border min-h-[110px] w-full resize-y rounded-[10px] border border-[rgb(var(--tinta-rgb)/0.55)] bg-papiro px-3.5 py-2.5 font-[inherit] text-[length:inherit] leading-6 text-tinta',
        invalido && 'border-vinho',
        className,
      )}
      {...props}
    />
  )
}

type SeletorProps = ComponentProps<'select'>

/** Seletor nativo no mesmo visual da entrada. */
export function Seletor({ className, ...props }: SeletorProps) {
  return (
    <select
      className={cn(
        'entrada box-border h-11 w-full cursor-pointer rounded-[10px] border border-[rgb(var(--tinta-rgb)/0.55)] bg-papiro px-3.5 font-[inherit] text-[length:inherit] text-tinta',
        className,
      )}
      {...props}
    />
  )
}

/** Entrada de senha com o botão de olho para mostrar e esconder. */
export function EntradaDeSenha({ className, ...props }: Omit<EntradaProps, 'type'>) {
  const [visivel, setVisivel] = useState(false)
  const Icone = visivel ? EyeOff : Eye
  return (
    <div className="relative">
      <Entrada
        type={visivel ? 'text' : 'password'}
        className={cn('pr-[46px]', className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisivel(!visivel)}
        aria-label={visivel ? 'Esconder senha' : 'Mostrar senha'}
        aria-pressed={visivel}
        className="absolute top-1.5 right-1.5 flex size-8 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-muted-foreground hover:bg-[rgb(var(--tinta-rgb)/0.08)] hover:text-tinta"
      >
        <Icone aria-hidden="true" size={18} strokeWidth={1.6} />
      </button>
    </div>
  )
}

interface AvisoDoFormularioProps {
  tipo: 'erro' | 'sucesso'
  children: ReactNode
  className?: string
}

/** Caixa de aviso dentro do formulário: erro (borda vinho) ou sucesso (borda azul). */
export function AvisoDoFormulario({ tipo, children, className }: AvisoDoFormularioProps) {
  const erro = tipo === 'erro'
  const Icone = erro ? AlertTriangle : Check
  return (
    <div
      role={erro ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2.5 rounded-[10px] border bg-papiro px-4 py-3 text-tinta',
        erro ? 'border-vinho' : 'border-azul-escuro',
        className,
      )}
    >
      <span className={cn('mt-[3px] flex', erro ? 'text-vinho' : 'text-azul-escuro')}>
        <Icone aria-hidden="true" size={18} strokeWidth={1.6} className="flex-none" />
      </span>
      <span className="min-w-0">{children}</span>
    </div>
  )
}
