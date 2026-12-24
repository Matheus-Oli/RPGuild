import { Phone } from 'lucide-react'
import { useEffect } from 'react'
import { AvatarNaChamada } from '@/features/voz/AvatarNaChamada'
import { entrarNaChamada } from '@/features/voz/chamada'
import { BotaoDoMicrofone } from '@/features/voz/Controles'
import { useCoresDaChamada } from '@/features/voz/cores'
import { useCartaoNaTela, useChamada } from '@/features/voz/estado'
import { useQuemEstaNaChamada } from '@/lib/api/chamada'

/** Quando o chat de voz não está na tela: quem está na voz (o contorno acende em quem fala), o microfone e o entrar. */
export function VozNoTopo({
  campanha,
  comEntrar,
  aoAbrirChat,
}: {
  campanha: { id: string; name: string }
  /** O botão de entrar (com o chat aberto, ele já está lá). */
  comEntrar: boolean
  aoAbrirChat: () => void
}) {
  const naApi = useQuemEstaNaChamada(campanha.id)
  const status = useChamada((s) => (s.campanha?.id === campanha.id ? s.status : 'fora'))
  const naChamada = useChamada((s) => s.participantes)
  const dentro = status === 'dentro'
  const pessoas = dentro ? naChamada : naApi
  const cores = useCoresDaChamada(campanha.id, pessoas)

  // Com os avatares aqui em cima, a miniatura solta só taparia a tela.
  useEffect(() => {
    if (!dentro) return
    useCartaoNaTela.setState(true, true)
    return () => useCartaoNaTela.setState(false, true)
  }, [dentro])

  if (pessoas.length === 0) return null
  return (
    <div className="ss-voz-topo">
      <button
        type="button"
        aria-label={`Na chamada: ${pessoas.map((p) => p.name).join(', ')}. Abrir o chat e a voz`}
        title={pessoas.map((p) => p.name).join(', ')}
        onClick={aoAbrirChat}
      >
        {pessoas.map((p) => (
          <AvatarNaChamada key={p.peerId} pessoa={p} cor={cores[p.userId]} />
        ))}
      </button>
      {dentro && <BotaoDoMicrofone />}
      {comEntrar && status === 'fora' && (
        <button
          type="button"
          className="ss-acao cura"
          title="Entrar na chamada"
          onClick={() => entrarNaChamada(campanha)}
        >
          <Phone aria-hidden="true" size={15} strokeWidth={2} /> Entrar
        </button>
      )}
    </div>
  )
}
