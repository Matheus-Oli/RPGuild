import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ComponentProps, PointerEvent } from 'react'
import { cn } from '@/lib/utils'

/**
 * Botão da RPGuild: o mesmo da Início do protótipo (classe `.specular`), azul com a borda
 * que pega a luz no lugar do cursor. Todos os botões do site usam esta cor; `perigo` é o vinho.
 */
const buttonVariants = cva(
  'specular cursor-pointer gap-2 whitespace-nowrap disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: '',
        perigo: 'perigo',
      },
      size: {
        default: 'h-11 rounded-[14px] px-[22px] text-[13px] tracking-[0.06em]',
        sm: 'h-[46px] rounded-[15px] px-[26px] text-[13px]',
        lg: 'h-14 rounded-[18px] px-11 text-[15px]',
        menu: 'h-12 flex-1 rounded-[14px] px-4 text-[14px] tracking-[0.12em]',
        linha: 'h-9 rounded-[12px] px-3.5 text-[12px] tracking-[0.06em]',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

/** Leva o brilho da borda para onde o cursor está. */
function moverLuz(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  el.style.setProperty('--x', `${Math.round(((e.clientX - r.left) / r.width) * 100)}%`)
  el.style.setProperty('--y', `${Math.round(((e.clientY - r.top) / r.height) * 100)}%`)
}

function apagarLuz(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--x', '50%')
  e.currentTarget.style.setProperty('--y', '0%')
}

function Button({
  className,
  variant,
  size,
  asChild = false,
  onPointerMove,
  onPointerLeave,
  ...props
}: ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      onPointerMove={(e: PointerEvent<HTMLButtonElement>) => {
        moverLuz(e)
        onPointerMove?.(e)
      }}
      onPointerLeave={(e: PointerEvent<HTMLButtonElement>) => {
        apagarLuz(e)
        onPointerLeave?.(e)
      }}
      {...props}
    />
  )
}

export { Button, buttonVariants }
