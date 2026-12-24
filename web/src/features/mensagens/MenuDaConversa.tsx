import { useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  BellOff,
  CircleHelp,
  EllipsisVertical,
  Tag,
  UserRound,
  UsersRound,
} from 'lucide-react'
import { Popover } from 'radix-ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  guardarConversa,
  linkDaConversa,
  silenciarConversa,
  type Conversa,
} from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { useAmigos } from '@/lib/api/taberna'
import { linkDoPerfil } from '@/lib/api/usuarios'
import { avisar } from '@/lib/avisos'
import { Flutuante, ItemDoMenu } from './Flutuante'
import { ModalApelido } from './ModalApelido'
import { outroDe } from './textos'

/** O "⋮" do cabeçalho: silenciar e, conforme a conversa, o grupo, o perfil e o apelido. */
export function MenuDaConversa({
  conversa,
  meuId,
  aoVerTour,
}: {
  conversa: Conversa
  meuId: string
  /** Só em Mensagens: na campanha, o tour é o da página dela. */
  aoVerTour?: () => void
}) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const amigos = useAmigos()
  const [aberto, setAberto] = useState(false)
  const [apelidando, setApelidando] = useState(false)
  const outro = conversa.type === 'direct' ? outroDe(conversa, meuId) : undefined
  const amigo = amigos.data?.find((a) => a.userId === outro?.userId)

  const silenciar = async () => {
    setAberto(false)
    try {
      const mudou = await silenciarConversa(conversa.id, !conversa.isMuted)
      guardarConversa(queryClient, mudou)
      avisar(
        !mudou.isMuted
          ? 'Os avisos desta conversa voltaram.'
          : conversa.type === 'direct'
            ? 'Conversa silenciada.'
            : 'Conversa silenciada. Só as menções a você avisam.',
      )
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
    }
  }

  return (
    <>
      <Popover.Root open={aberto} onOpenChange={setAberto}>
        <Popover.Trigger asChild>
          <button
            type="button"
            className="ms-icone"
            aria-label="Opções da conversa"
            title="Opções da conversa"
          >
            <EllipsisVertical aria-hidden="true" size={20} strokeWidth={1.8} />
          </button>
        </Popover.Trigger>
        <Flutuante align="end" aria-label="Opções da conversa">
          <div className="ms-menu">
            <ItemDoMenu icone={conversa.isMuted ? Bell : BellOff} onClick={() => void silenciar()}>
              {conversa.isMuted ? 'Voltar a avisar' : 'Silenciar'}
            </ItemDoMenu>
            {conversa.type === 'group' && (
              <ItemDoMenu
                icone={UsersRound}
                onClick={() => void navigate(`${linkDaConversa(conversa.id)}/grupo`)}
              >
                Ver o grupo
              </ItemDoMenu>
            )}
            {amigo && (
              <ItemDoMenu
                icone={Tag}
                onClick={() => {
                  setAberto(false)
                  setApelidando(true)
                }}
              >
                {amigo.alias ? 'Mudar o apelido' : 'Dar um apelido'}
              </ItemDoMenu>
            )}
            {outro && (
              <ItemDoMenu icone={UserRound} onClick={() => void navigate(linkDoPerfil(outro.nick))}>
                Ver o perfil
              </ItemDoMenu>
            )}
            {aoVerTour && (
              <ItemDoMenu
                icone={CircleHelp}
                onClick={() => {
                  setAberto(false)
                  aoVerTour()
                }}
              >
                Ver o tour
              </ItemDoMenu>
            )}
          </div>
        </Flutuante>
      </Popover.Root>
      {amigo && (
        <ModalApelido amigo={amigo} aberto={apelidando} aoFechar={() => setApelidando(false)} />
      )}
    </>
  )
}
