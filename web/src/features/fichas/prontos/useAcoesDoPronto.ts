import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  chaveDaFicha,
  chaveDasFichas,
  chaveDosProntos,
  devolverPronto,
  disponibilizarFicha,
  escolherPronto,
  ligarProntos,
  type PersonagemPronto,
} from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'

/** Quem vê e se está ligado: o que o mestre muda num personagem pronto. */
export type Disponibilidade = Pick<PersonagemPronto, 'available' | 'viewerIds'>

/** As ações de um personagem pronto, com a lista e a ficha atualizadas em seguida. */
export function useAcoesDoPronto(campanhaId: string) {
  const queryClient = useQueryClient()
  const [ocupado, setOcupado] = useState(false)

  const recarregar = (id?: string) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: chaveDasFichas(campanhaId) }),
      id && queryClient.invalidateQueries({ queryKey: chaveDaFicha(id), exact: true }),
    ])

  /** Roda a ação e conta se deu certo; o erro vira aviso e a tela mostra de novo o que vale. */
  const rodar = async (id: string | undefined, acao: () => Promise<void>, aviso?: string) => {
    setOcupado(true)
    try {
      await acao()
      if (aviso) avisar(aviso)
      return true
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
      return false
    } finally {
      await recarregar(id)
      setOcupado(false)
    }
  }

  return {
    ocupado,
    /** Jogador: a ficha passa a ser dele. */
    usar: (id: string, nome: string) =>
      rodar(id, () => escolherPronto(id), `${nome} agora é o seu personagem.`),
    /** Mestre: liga, desliga ou muda quem vê. A chave responde na hora. */
    mudar: (id: string, dados: Disponibilidade) => {
      queryClient.setQueryData<PersonagemPronto[]>(chaveDosProntos(campanhaId), (lista) =>
        lista?.map((p) => (p.id === id ? { ...p, ...dados } : p)),
      )
      return rodar(id, () => disponibilizarFicha(id, { isReady: true, ...dados }))
    },
    /** Mestre: liga ou desliga vários de uma vez. */
    ligarVarios: (ids: string[], ligar: boolean) =>
      rodar(
        undefined,
        () => ligarProntos(campanhaId, ids, ligar),
        `${ids.length === 1 ? '1 ficha' : `${ids.length} fichas`} ${ligar ? 'liberada' : 'desligada'}${ids.length === 1 ? '' : 's'}.`,
      ),
    /** Mestre: a ficha vira personagem pronto (desligado) ou volta a ser NPC. */
    converter: (id: string, isReady: boolean) =>
      rodar(
        id,
        () => disponibilizarFicha(id, { isReady, available: false, viewerIds: null }),
        isReady ? 'Agora é um personagem pronto.' : 'Agora é uma ficha de NPC.',
      ),
    /** Jogador devolve ou mestre pega de volta. Lança o erro para o modal mostrar. */
    devolver: (id: string) => devolverPronto(id),
    recarregar,
  }
}
