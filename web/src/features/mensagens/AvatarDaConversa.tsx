import type { CSSProperties } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import { coresDe } from '@/features/voz/cores'
import { useGrade } from '@/lib/api/campanhas'
import { useConversas, type Conversa } from '@/lib/api/conversas'
import { iniciais } from '@/lib/pessoas'
import { nomeDaConversa, outroDe } from './textos'

/** O avatar da pessoa, a foto do grupo ou a capa da campanha. Sem imagem, as iniciais numa cor fixa da conversa. */
export function AvatarDaConversa({ conversa, meuId }: { conversa: Conversa; meuId: string }) {
  const outro = outroDe(conversa, meuId)
  if (conversa.type === 'direct') {
    return <Avatar nome={outro?.name ?? '?'} url={outro?.avatarUrl ?? null} />
  }
  if (conversa.campaignId) {
    return <AvatarDaCampanha conversa={conversa} meuId={meuId} campanhaId={conversa.campaignId} />
  }
  return <AvatarDoGrupo conversa={conversa} meuId={meuId} imagem={conversa.imageUrl} />
}

function AvatarDaCampanha({
  campanhaId,
  ...resto
}: {
  conversa: Conversa
  meuId: string
  campanhaId: string
}) {
  const capa = useGrade().data?.find((c) => c.id === campanhaId)?.coverUrl ?? null
  return <AvatarDoGrupo {...resto} imagem={capa} />
}

function AvatarDoGrupo({
  conversa,
  meuId,
  imagem,
}: {
  conversa: Conversa
  meuId: string
  imagem: string | null
}) {
  // Com todas juntas, duas conversas não caem na mesma cor.
  const outras = (useConversas().data ?? []).filter((c) => c.type !== 'direct')
  const cor = coresDe([conversa, ...outras].map((c) => ({ userId: c.id })))[conversa.id]
  return (
    <span className="ms-av-grupo" aria-hidden="true" style={{ '--cor': cor } as CSSProperties}>
      {imagem ? <img src={imagem} alt="" /> : iniciais(nomeDaConversa(conversa, meuId))}
    </span>
  )
}
