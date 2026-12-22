import { useQueryClient } from '@tanstack/react-query'
import { MessageCircle } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { abrirConversaCom, linkDaConversa } from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'

interface BotaoDeMensagemProps {
  userId: string
  size?: ComponentProps<typeof Button>['size']
  className?: string
}

/** Abre a conversa privada com um amigo (no perfil e na Taberna). */
export function BotaoDeMensagem({ userId, size, className }: BotaoDeMensagemProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [ocupado, setOcupado] = useState(false)

  const abrir = async () => {
    setOcupado(true)
    try {
      const conversa = await abrirConversaCom(queryClient, userId)
      void navigate(linkDaConversa(conversa.id))
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
      setOcupado(false)
    }
  }

  return (
    <Button
      type="button"
      size={size}
      className={className}
      disabled={ocupado}
      onClick={() => void abrir()}
    >
      <MessageCircle aria-hidden="true" size={16} strokeWidth={1.8} /> MENSAGEM
    </Button>
  )
}
