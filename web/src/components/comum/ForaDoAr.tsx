import { CloudOff, WifiOff, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { tentarServidor, useServidor, type MotivoDaFalha } from '@/lib/servidor'
import { EstadoVazio } from './EstadoVazio'
import { Pagina } from './Pagina'

const TEXTOS: Record<MotivoDaFalha, { titulo: string; texto: string }> = {
  servidor: {
    titulo: 'O servidor está fora do ar',
    texto: 'Ele pode estar reiniciando. O site tenta de novo sozinho até ele voltar.',
  },
  conexao: {
    titulo: 'Sem conexão com o servidor',
    texto: 'Confira a sua internet. O site tenta de novo sozinho até a conexão voltar.',
  },
}

function BotaoTentar({ className }: { className?: string }) {
  const tentando = useServidor((s) => s.tentando)
  return (
    <Button
      type="button"
      size="linha"
      className={className}
      disabled={tentando}
      onClick={() => void tentarServidor()}
    >
      {tentando ? 'TENTANDO...' : 'TENTAR DE NOVO'}
    </Button>
  )
}

/**
 * Faixa no alto de qualquer tela enquanto a API não responde. A tela continua embaixo, com o que a
 * pessoa estava escrevendo. Some sozinha quando a API volta; fechada, só reaparece na próxima queda.
 */
export function FaixaForaDoAr() {
  const motivo = useServidor((s) => s.motivo)
  return motivo && <Faixa motivo={motivo} />
}

function Faixa({ motivo }: { motivo: MotivoDaFalha }) {
  const [fechada, setFechada] = useState(false)
  if (fechada) return null

  const { titulo, texto } = TEXTOS[motivo]
  const Icone = motivo === 'servidor' ? CloudOff : WifiOff
  return (
    <div
      role="alert"
      className="faixa-fora-do-ar fixed inset-x-3 top-[76px] z-[80] mx-auto flex max-w-[680px] items-start gap-3 rounded-[14px] border border-vinho bg-papiro py-3 pr-2 pl-4 shadow-card sm:items-center lg:top-[90px]"
    >
      <Icone
        aria-hidden="true"
        size={20}
        strokeWidth={1.8}
        className="mt-0.5 flex-none text-vinho sm:mt-0"
      />
      <div className="flex min-w-0 flex-auto flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4">
        <div className="min-w-0 flex-auto leading-snug">
          <strong className="block text-vinho">{titulo}</strong>
          <span className="text-muted-foreground">{texto}</span>
        </div>
        <BotaoTentar className="flex-none self-start sm:self-center" />
      </div>
      <button
        type="button"
        aria-label="Fechar aviso"
        className="flex size-9 flex-none cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-tinta/10"
        onClick={() => setFechada(true)}
      >
        <X aria-hidden="true" size={18} strokeWidth={1.8} />
      </button>
    </div>
  )
}

/** O mesmo aviso no lugar do conteúdo, para a tela que não tem nada para mostrar sem a API. */
export function CartaoForaDoAr() {
  const motivo = useServidor((s) => s.motivo)
  if (!motivo) return null
  return (
    <div className="cartao-fora-do-ar">
      <EstadoVazio {...TEXTOS[motivo]} acoes={<BotaoTentar />} />
    </div>
  )
}

/** A página enquanto os dados não chegam: vazia ou, com a API fora do ar, o aviso. */
export function PaginaEmEspera() {
  return (
    <Pagina>
      <CartaoForaDoAr />
    </Pagina>
  )
}
