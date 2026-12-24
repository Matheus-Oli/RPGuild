import { useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Pin, PinOff } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useState } from 'react'
import {
  fixarMensagem,
  trocarMensagem,
  useFixadas,
  type Conversa,
  type Mensagem,
} from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'
import { Flutuante } from './Flutuante'
import { primeiroNome, resumoDaMensagem } from './textos'

interface FixadasProps {
  conversa: Conversa
  meuId: string
  aoIrPara: (mensagemId: string) => void
}

/** A faixa embaixo do cabeçalho: com uma fixada, clicar leva até ela; com mais, abre a lista. */
export function Fixadas({ conversa, meuId, aoIrPara }: FixadasProps) {
  const queryClient = useQueryClient()
  const [aberta, setAberta] = useState(false)
  const fixadas = useFixadas(conversa.id).data ?? []
  const [ultima] = fixadas
  if (!ultima) return null

  const linha = (m: Mensagem) => (
    <>
      <b>{m.author.userId === meuId ? 'Você' : primeiroNome(m.author.name)}</b>
      <span>{resumoDaMensagem(m)}</span>
    </>
  )

  if (fixadas.length === 1) {
    return (
      <button type="button" className="ms-fixadas" onClick={() => aoIrPara(ultima.id)}>
        <Pin aria-label="Fixada" size={16} strokeWidth={2} />
        {linha(ultima)}
      </button>
    )
  }

  const tirar = async (m: Mensagem) => {
    try {
      trocarMensagem(queryClient, conversa.id, await fixarMensagem(conversa.id, m.id, false))
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
    }
  }

  return (
    <Popover.Root open={aberta} onOpenChange={setAberta}>
      <Popover.Trigger asChild>
        <button type="button" className="ms-fixadas">
          <Pin aria-hidden="true" size={16} strokeWidth={2} />
          {linha(ultima)}
          <span className="ms-fixadas-total">
            <span className="num">{fixadas.length}</span> fixadas
            <ChevronDown aria-hidden="true" size={16} strokeWidth={2} />
          </span>
        </button>
      </Popover.Trigger>
      <Flutuante align="end" aria-label="Mensagens fixadas">
        <ul className="ms-lista-fixadas">
          {fixadas.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                className="ms-fixada"
                onClick={() => {
                  setAberta(false)
                  aoIrPara(m.id)
                }}
              >
                {linha(m)}
              </button>
              {conversa.canSend && (
                <button
                  type="button"
                  className="ms-icone"
                  aria-label="Tirar das fixadas"
                  title="Tirar das fixadas"
                  onClick={() => void tirar(m)}
                >
                  <PinOff aria-hidden="true" size={17} strokeWidth={1.8} />
                </button>
              )}
            </li>
          ))}
        </ul>
      </Flutuante>
    </Popover.Root>
  )
}
