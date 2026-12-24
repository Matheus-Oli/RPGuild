import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { useChamadasAoVivo } from '@/lib/api/chamada'
import { useAvisos } from '@/lib/avisos'
import { useEventoDoSininho } from '@/lib/tempo-real/sininho'
import { useAtalhoDoMicrofone } from './atalho'
import { destravarSom, entrarNaChamada, sairDaChamada } from './chamada'
import { expandirChamada, useCartaoNaTela, useChamada } from './estado'
import { ChamadaPorCima } from './ChamadaPorCima'
import { abrirAoTrocarDeAba, useForaDoNavegador } from './foraDoNavegador'
import { MiniaturaDaChamada } from './MiniaturaDaChamada'
import { TelaDaChamada } from './TelaDaChamada'

/** Qualquer um destes libera o som que o navegador segurou. */
const EVENTOS_DE_INTERACAO = ['click', 'keydown', 'touchend'] as const

/** A chamada de voz no site inteiro: a tela dela, a miniatura ou a janelinha por cima dos programas, e o aviso de que o grupo abriu uma. */
export function ChamadaDeVoz() {
  const fora = useChamada((s) => s.status === 'fora')
  useChamadasAoVivo()
  useEventoDoSininho('NotificationCreated', ({ type, data }) => {
    if (type !== 'call_started') return
    const campanha = { id: String(data.campaignId), name: String(data.campaignName) }
    if (useChamada.getState().campanha?.id === campanha.id) return
    const quem = String(data.name || data.nick)
    useAvisos.getState().mostrar(`${quem} abriu a chamada de voz de ${campanha.name}.`, 'ok', {
      rotulo: 'Entrar',
      aoClicar: () => entrarNaChamada(campanha),
    })
  })
  return fora ? null : <NaChamada />
}

function NaChamada() {
  const expandida = useChamada((s) => s.expandida)
  const somBloqueado = useChamada((s) => s.somBloqueado)
  const janela = useForaDoNavegador((s) => s.janela)
  const cartaoNaTela = useCartaoNaTela()
  const { pathname } = useLocation()

  // Foi para outra página (um link da tela, o voltar do navegador): a chamada vira miniatura.
  useEffect(() => () => expandirChamada(false), [pathname])

  useEffect(() => {
    if (!somBloqueado) return
    EVENTOS_DE_INTERACAO.forEach((ev) => window.addEventListener(ev, destravarSom, true))
    return () =>
      EVENTOS_DE_INTERACAO.forEach((ev) => window.removeEventListener(ev, destravarSom, true))
  }, [somBloqueado])

  // Fechar a aba avisa a API na hora, sem esperar ela perceber a queda.
  useEffect(() => {
    window.addEventListener('pagehide', sairDaChamada)
    return () => window.removeEventListener('pagehide', sairDaChamada)
  }, [])

  useEffect(abrirAoTrocarDeAba, [])
  useAtalhoDoMicrofone()

  return (
    <>
      {janela && <ChamadaPorCima janela={janela} />}
      {expandida ? <TelaDaChamada /> : !janela && !cartaoNaTela && <MiniaturaDaChamada />}
    </>
  )
}
