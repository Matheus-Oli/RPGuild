import { useQueryClient } from '@tanstack/react-query'
import { Copy, Link2 } from 'lucide-react'
import { useState } from 'react'
import { Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import {
  chaveDoLink,
  desativarLink,
  gerarLink,
  useLinkDeConvite,
  type LinkAtivo,
} from '@/lib/api/linksDeConvite'
import { isApiError } from '@/lib/api/problem'
import { avisar } from '@/lib/avisos'
import { diaDoMes, hora } from '@/lib/datas'
import { cn } from '@/lib/utils'

const enderecoDo = (link: LinkAtivo) => `${window.location.origin}/convite/${link.code}`

async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return false
  }
}

const botaoDeTexto =
  'cursor-pointer border-0 bg-transparent p-0 font-semibold underline-offset-2 hover:underline disabled:opacity-50'

/**
 * O link de convite de quem está logado, para mandar em qualquer lugar: o da campanha (só o mestre)
 * ou, sem `campanhaId`, o de amizade. Um clique gera e copia; vale 7 dias, sem limite de usos.
 */
export function LinkDeConvite({
  campanhaId,
  className,
}: {
  campanhaId?: string
  className?: string
}) {
  const queryClient = useQueryClient()
  const { data: link, isPending, isError } = useLinkDeConvite(campanhaId)
  const [ocupado, setOcupado] = useState(false)

  const agir = async (acao: () => Promise<void>) => {
    setOcupado(true)
    try {
      await acao()
    } catch (erro) {
      avisar(
        isApiError(erro) && erro.problem.detail
          ? erro.problem.detail
          : 'Não foi possível. Tente de novo.',
        'erro',
      )
      void queryClient.invalidateQueries({ queryKey: chaveDoLink(campanhaId) })
    } finally {
      setOcupado(false)
    }
  }

  const gerar = () =>
    agir(async () => {
      const novo = await gerarLink(campanhaId)
      queryClient.setQueryData(chaveDoLink(campanhaId), novo)
      // Alguns navegadores só deixam copiar no próprio clique: aí o link fica na tela com COPIAR.
      const copiou = await copiar(enderecoDo(novo))
      const antigo = link ? ' O antigo não funciona mais.' : ''
      avisar(
        copiou ? `Link copiado.${antigo}` : `Link gerado.${antigo} Use COPIAR para compartilhar.`,
      )
    })

  const desativar = () =>
    agir(async () => {
      await desativarLink(campanhaId)
      queryClient.setQueryData(chaveDoLink(campanhaId), null)
      avisar('Link desativado. Quem abrir não entra mais.')
    })

  const copiarAtual = async (atual: LinkAtivo) => {
    if (await copiar(enderecoDo(atual))) avisar('Link copiado.')
    else avisar('Não foi possível copiar. Selecione o link e copie.', 'erro')
  }

  const explicacao = campanhaId
    ? 'Quem abrir o link e confirmar entra na campanha na hora, mesmo sem ser seu amigo.'
    : 'Quem abrir o link e confirmar vira seu amigo na hora.'

  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      {link ? (
        <>
          <div className="flex flex-wrap items-center gap-2.5">
            <Entrada
              readOnly
              aria-label="Link de convite"
              value={enderecoDo(link)}
              className="min-w-0 flex-[1_1_240px]"
              onFocus={(e) => e.currentTarget.select()}
            />
            <Button
              type="button"
              className="max-sm:w-full"
              disabled={ocupado}
              onClick={() => void copiarAtual(link)}
            >
              <Copy aria-hidden="true" size={16} strokeWidth={1.8} /> COPIAR LINK
            </Button>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[15px] leading-5 text-muted-foreground">
            <span className="flex-[1_1_260px]">
              {explicacao} Vale até {diaDoMes(link.expiresAt)}, {hora(new Date(link.expiresAt))}.
            </span>
            <span className="flex gap-5">
              <button
                type="button"
                className={cn(botaoDeTexto, 'text-azul-escuro')}
                title="O link atual para de funcionar"
                disabled={ocupado}
                onClick={() => void gerar()}
              >
                Gerar outro
              </button>
              <button
                type="button"
                className={cn(botaoDeTexto, 'text-vinho')}
                disabled={ocupado}
                onClick={() => void desativar()}
              >
                Desativar
              </button>
            </span>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5">
          <span className="flex-[1_1_240px] text-[15px] leading-5 text-muted-foreground">
            {isError
              ? 'Não foi possível carregar o link. Tente de novo.'
              : `${explicacao} Vale por 7 dias.`}
          </span>
          <Button
            type="button"
            className="max-sm:w-full"
            disabled={ocupado || isPending || isError}
            onClick={() => void gerar()}
          >
            <Link2 aria-hidden="true" size={17} strokeWidth={1.8} /> GERAR LINK
          </Button>
        </div>
      )}
    </div>
  )
}
