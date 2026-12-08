import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Campo, Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { ERRO_DE_CONEXAO } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import { enviarPedido, type PedidoEnviado } from '@/lib/api/taberna'
import { reduzMovimento } from '@/lib/movimento'
import { cn } from '@/lib/utils'

const esquema = z.object({ emailOrNick: z.string().trim().min(1) })

type Dados = z.infer<typeof esquema>

/** O campo só recebe o foco depois que o painel termina de abrir. */
const FOCO_MS = 420

/** O erro do envio, no próprio campo: 404 com o texto da tela; 400 e 409 com o da API. */
function mensagemDoEnvio(erro: unknown): string {
  if (!isApiError(erro)) return ERRO_DE_CONEXAO
  const { status, problem } = erro
  if (status === 404) return 'Ninguém encontrado com esse e-mail ou nick.'
  const doCampo = problem.errors?.emailOrNick?.[0] ?? Object.values(problem.errors ?? {})[0]?.[0]
  return doCampo ?? problem.detail ?? problem.title ?? ERRO_DE_CONEXAO
}

interface FormDoPedidoProps {
  aberto: boolean
  onFechar: () => void
  onEnviado: (pedido: PedidoEnviado) => void
}

/** O painel "E-mail ou nick do amigo", que abre pelo ENVIAR SOLICITAÇÃO. */
export function FormDoPedido({ aberto, onFechar, onEnviado }: FormDoPedidoProps) {
  const form = useRef<HTMLFormElement>(null)
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setFocus,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: { emailOrNick: '' } })

  useEffect(() => {
    if (!aberto) return
    const t = window.setTimeout(() => setFocus('emailOrNick'), FOCO_MS)
    return () => window.clearTimeout(t)
  }, [aberto, setFocus])

  /** Campo vazio: o formulário balança, como no protótipo. */
  const balancar = () => {
    setFocus('emailOrNick')
    if (reduzMovimento() || !form.current?.animate) return
    form.current.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-8px)' },
        { transform: 'translateX(7px)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(3px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 420, easing: 'ease-out' },
    )
  }

  const enviarValido = async ({ emailOrNick }: Dados) => {
    clearErrors()
    let pedido: PedidoEnviado
    try {
      pedido = await enviarPedido(emailOrNick)
    } catch (erro) {
      setError('emailOrNick', { type: 'api', message: mensagemDoEnvio(erro) })
      return
    }
    reset()
    onEnviado(pedido)
  }

  const enviar = (e: FormEvent<HTMLFormElement>) => void handleSubmit(enviarValido, balancar)(e)

  const fechar = () => {
    clearErrors()
    onFechar()
  }

  const tecla = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') fechar()
  }

  return (
    <div className={cn('tb-painel', aberto && 'aberta')} inert={!aberto}>
      <div>
        <form
          ref={form}
          noValidate
          onSubmit={enviar}
          className="mb-8 flex flex-wrap items-end gap-4 overflow-hidden rounded-[18px] border bg-papiro p-6"
        >
          <div className="min-w-0 flex-[1_1_320px]">
            <Campo
              id="tb-pedido"
              rotulo="E-mail ou nick do amigo"
              erro={errors.emailOrNick?.message}
            >
              <Entrada
                id="tb-pedido"
                type="text"
                autoComplete="off"
                placeholder="muirenn ou muirenn@email.com"
                invalido={!!errors.emailOrNick?.message}
                onKeyDown={tecla}
                {...register('emailOrNick')}
              />
            </Campo>
          </div>
          <Button type="submit" disabled={isSubmitting}>
            ENVIAR PEDIDO
          </Button>
          <Button type="button" variant="perigo" onClick={fechar}>
            CANCELAR
          </Button>
        </form>
      </div>
    </div>
  )
}
