import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { abrirConversaCom, linkDaConversa, useConversas } from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { useAmigos } from '@/lib/api/taberna'
import { avisar } from '@/lib/avisos'
import { outroDe } from './textos'

/** As conversas (a mais recente primeiro) e os amigos com quem ainda não se falou. */
export function useListaDeConversas(meuId: string) {
  const conversas = useConversas()
  const amigos = useAmigos()
  const todas = conversas.data ?? []
  const comConversa = new Set(
    todas.filter((c) => c.type === 'direct').map((c) => outroDe(c, meuId)?.userId),
  )
  return {
    conversas: todas,
    semConversa: (amigos.data ?? []).filter((a) => !comConversa.has(a.userId)),
    carregou: conversas.isSuccess && amigos.isSuccess,
    erro: conversas.isError && !conversas.data,
    tentarDeNovo: () => void conversas.refetch(),
  }
}

/** Abre (ou cria) a conversa com um amigo. */
export function useAbrirAmigo(userId: string, aoAbrir?: () => void) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [abrindo, setAbrindo] = useState(false)

  const abrir = async () => {
    setAbrindo(true)
    try {
      const conversa = await abrirConversaCom(queryClient, userId)
      void navigate(linkDaConversa(conversa.id))
      aoAbrir?.()
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
    } finally {
      setAbrindo(false)
    }
  }

  return { abrindo, abrir: () => void abrir() }
}
