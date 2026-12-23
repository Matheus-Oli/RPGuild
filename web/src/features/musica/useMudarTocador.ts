import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { mensagemDoErro } from '@/lib/api/formulario'
import { chaveDasMusicas, type MusicasDaCampanha, type Tocador } from '@/lib/api/musicas'
import { avisar } from '@/lib/avisos'

/** Guarda na hora o tocador que a API respondeu, sem esperar o aviso em tempo real. */
export function useMudarTocador(campanhaId: string) {
  const queryClient = useQueryClient()
  return useCallback(
    (resposta: Promise<Tocador>) =>
      resposta.then(
        (player) => {
          queryClient.setQueryData<MusicasDaCampanha>(chaveDasMusicas(campanhaId), (d) =>
            d && player.version >= d.player.version ? { ...d, player } : d,
          )
        },
        (e: unknown) => avisar(mensagemDoErro(e), 'erro'),
      ),
    [campanhaId, queryClient],
  )
}
