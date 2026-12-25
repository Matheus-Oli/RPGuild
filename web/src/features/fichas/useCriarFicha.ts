import { useQueryClient } from '@tanstack/react-query'
import { useContext, useState } from 'react'
import { useNavigate } from 'react-router'
import type { ImagemNoForm } from '@/features/campanhas/imagens'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { chaveDasFichas, criarFicha } from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import { enviarImagem } from '@/lib/api/uploads'
import { ContextoDaPronta } from './criacao'

/** O nome da ficha nova: o erro para mostrar no campo, ou null se está bom. */
export function erroDoNome(nome: string) {
  const limpo = nome.trim()
  if (!limpo) return 'Dê um nome ao personagem.'
  if (limpo.length > 80) return 'Use até 80 caracteres.'
  return null
}

/**
 * Cria a ficha (`POST /api/campaigns/{id}/characters`) com o retrato e abre a página dela. Usado
 * pelo "Nova ficha" simples e pelo assistente do sistema.
 */
export function useCriarFicha(campanha: DetalheDaCampanha, aoCriar: () => void) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const pronta = useContext(ContextoDaPronta)
  const [erroNoNome, setErroNoNome] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [criando, setCriando] = useState(false)

  /**
   * `estadoDaNavegacao` vai no `state` da navegação para a ficha (ex.: o nível alvo do assistente);
   * `notas`, o `notes` inicial (a aba Anotações).
   */
  const criar = async (
    nome: string,
    retrato: ImagemNoForm,
    dados: unknown,
    estadoDaNavegacao?: unknown,
    notas?: Record<string, unknown>,
  ) => {
    const doNome = erroDoNome(nome)
    setErroNoNome(doNome)
    if (doNome) return
    setErro(null)
    setCriando(true)
    try {
      const portraitPath =
        retrato.tipo === 'nova' ? await enviarImagem(retrato.imagem, 'portrait') : undefined
      const data = {
        ...((dados ?? {}) as Record<string, unknown>),
        system: campanha.system.slug,
      }
      const ficha = await criarFicha(campanha.id, {
        name: nome.trim(),
        portraitPath,
        data,
        ...(notas ? { notes: notas } : {}),
        ...(pronta ? { isReady: true } : {}),
      })
      void queryClient.invalidateQueries({ queryKey: chaveDasFichas(campanha.id) })
      aoCriar()
      await navigate(`/campanhas/${campanha.id}/fichas/${ficha.id}`, { state: estadoDaNavegacao })
    } catch (e) {
      const daApi = isApiError(e) ? e.problem.errors?.name?.[0] : undefined
      if (daApi) setErroNoNome(daApi)
      else setErro(mensagemDoErro(e))
      setCriando(false)
    }
  }

  return { criar, criando, erro, erroNoNome, setErroNoNome }
}
