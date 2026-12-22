import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { useUsuario } from '@/lib/api/me'
import { useEventoDaCampanha, useMapaAbertoNoHub } from '@/lib/tempo-real/campanha'
import { FilaDeAvatares, type AvatarNaFila } from '../campanhas/comum'
import { papelNaDica } from '../campanhas/textos'
import { corDaPessoa } from './cores'

const MAXIMO_NA_FILA = 5

/** Quem está com o mapa aberto agora. O anel de cada avatar tem a cor do ponteiro da pessoa. */
export function Presentes({ campanha, mapaId }: { campanha: DetalheDaCampanha; mapaId: string }) {
  const queryClient = useQueryClient()
  const { usuario } = useUsuario()
  const [presentes, setPresentes] = useState<string[]>([])

  useEventoDaCampanha('MindMapPresenceChanged', ({ mindMapId, userIds }) => {
    if (mindMapId === mapaId) setPresentes(userIds)
  })
  // Quem acabou de entrar na campanha ainda não está na lista de jogadores desta tela.
  useEventoDaCampanha('MemberChanged', () => {
    void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanha.id) })
  })
  useMapaAbertoNoHub(campanha.id, mapaId)

  const mesa = [
    { pessoa: campanha.gm, papel: 'gm' as const },
    ...campanha.players.map((pessoa) => ({ pessoa, papel: 'player' as const })),
  ].filter(({ pessoa }) => presentes.includes(pessoa.userId))
  // A própria pessoa por último: com muita gente, é ela que vai para o "+N".
  const souEu = (id: string) => id === usuario?.id
  mesa.sort((a, b) => Number(souEu(a.pessoa.userId)) - Number(souEu(b.pessoa.userId)))
  if (!mesa.length) return null

  const itens: AvatarNaFila[] = mesa.map(({ pessoa, papel }) => ({
    pessoa,
    detalhe: papelNaDica(papel, souEu(pessoa.userId)),
    mestre: papel === 'gm',
    anel: corDaPessoa(pessoa.userId),
  }))
  return (
    <div
      className="mm-painel mm-presentes"
      role="group"
      aria-label={`No mapa agora: ${mesa.length}`}
    >
      <FilaDeAvatares itens={itens} maximo={MAXIMO_NA_FILA} focavel />
    </div>
  )
}
