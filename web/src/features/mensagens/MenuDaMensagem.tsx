import { useQueryClient } from '@tanstack/react-query'
import { Copy, Pencil, Pin, PinOff, Plus, Reply, Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
  apagarMensagem,
  fixarMensagem,
  marcarApagada,
  trocarMensagem,
  type Mensagem,
} from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { Emojis, Flutuante, ItemDoMenu } from './Flutuante'
import { useReagir } from './useReagir'

const RAPIDAS = ['👍', '❤️', '😂', '😮', '😢', '🎲']

export type TelaDoMenu = 'menu' | 'emojis' | 'apagar'

interface MenuDaMensagemProps {
  conversaId: string
  mensagem: Mensagem
  meuId: string
  /** Sem poder escrever na conversa, sobra copiar e apagar. */
  podeEscrever: boolean
  telaInicial: TelaDoMenu
  aoFechar: () => void
  aoResponder: () => void
  aoEditar: () => void
}

/** O que dá para fazer com uma mensagem: reagir, responder, editar, copiar, fixar e apagar. */
export function MenuDaMensagem({
  conversaId,
  mensagem,
  meuId,
  podeEscrever,
  telaInicial,
  aoFechar,
  aoResponder,
  aoEditar,
}: MenuDaMensagemProps) {
  const queryClient = useQueryClient()
  const [tela, setTela] = useState(telaInicial)
  const reagirCom = useReagir(conversaId, mensagem, meuId)
  const minha = mensagem.author.userId === meuId
  const minhaReacao = mensagem.reactions.find((r) => r.userId === meuId)?.emoji

  const rodar = async (acao: () => Promise<void>) => {
    aoFechar()
    try {
      await acao()
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
    }
  }

  const escolherReacao = (emoji: string) => {
    aoFechar()
    void reagirCom(emoji)
  }

  const copiar = async () => {
    aoFechar()
    try {
      await navigator.clipboard.writeText(mensagem.text)
      avisar('Texto copiado.')
    } catch {
      avisar('Não deu para copiar o texto.', 'erro')
    }
  }

  return (
    <Flutuante
      aria-label="Opções da mensagem"
      align={minha ? 'end' : 'start'}
      // Responder e editar levam o foco para a caixa deles.
      onCloseAutoFocus={(e) => e.preventDefault()}
    >
      {tela === 'emojis' && <Emojis aoEscolher={escolherReacao} />}
      {tela === 'apagar' && (
        <div className="ms-menu ms-menu-apagar">
          <p>Apagar para todos?</p>
          <div>
            <button type="button" className="ms-menu-botao" onClick={aoFechar}>
              Cancelar
            </button>
            <button
              type="button"
              className="ms-menu-botao ms-menu-perigo"
              autoFocus
              onClick={() =>
                void rodar(async () => {
                  await apagarMensagem(conversaId, mensagem.id)
                  marcarApagada(queryClient, conversaId, mensagem.id)
                })
              }
            >
              Apagar
            </button>
          </div>
        </div>
      )}
      {tela === 'menu' && (
        <div className="ms-menu">
          {podeEscrever && (
            <div className="ms-rapidas" role="group" aria-label="Reagir">
              {RAPIDAS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`Reagir com ${emoji}`}
                  aria-pressed={emoji === minhaReacao}
                  className={cn(emoji === minhaReacao && 'ms-atual')}
                  onClick={() => escolherReacao(emoji)}
                >
                  {emoji}
                </button>
              ))}
              <button
                type="button"
                aria-label="Mais emojis"
                title="Mais emojis"
                onClick={() => setTela('emojis')}
              >
                <Plus aria-hidden="true" size={20} strokeWidth={2} />
              </button>
            </div>
          )}
          {mensagem.reactions.length > 0 && (
            <ul className="ms-quem-reagiu" aria-label="Quem reagiu">
              {mensagem.reactions.map((r) => (
                <li key={r.userId}>
                  {r.emoji} {r.userId === meuId ? 'Você' : r.name}
                </li>
              ))}
            </ul>
          )}
          {podeEscrever && (
            <ItemDoMenu
              icone={Reply}
              onClick={() => {
                aoFechar()
                aoResponder()
              }}
            >
              Responder
            </ItemDoMenu>
          )}
          {podeEscrever && minha && (
            <ItemDoMenu
              icone={Pencil}
              onClick={() => {
                aoFechar()
                aoEditar()
              }}
            >
              Editar
            </ItemDoMenu>
          )}
          {mensagem.text && (
            <ItemDoMenu icone={Copy} onClick={() => void copiar()}>
              Copiar o texto
            </ItemDoMenu>
          )}
          {podeEscrever && (
            <ItemDoMenu
              icone={mensagem.pinnedAt ? PinOff : Pin}
              onClick={() =>
                void rodar(async () =>
                  trocarMensagem(
                    queryClient,
                    conversaId,
                    await fixarMensagem(conversaId, mensagem.id, !mensagem.pinnedAt),
                  ),
                )
              }
            >
              {mensagem.pinnedAt ? 'Tirar das fixadas' : 'Fixar na conversa'}
            </ItemDoMenu>
          )}
          {minha && (
            <ItemDoMenu icone={Trash2} className="ms-perigo" onClick={() => setTela('apagar')}>
              Apagar
            </ItemDoMenu>
          )}
        </div>
      )}
    </Flutuante>
  )
}
