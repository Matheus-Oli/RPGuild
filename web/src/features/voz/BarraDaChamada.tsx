import { Mic, MicOff, PhoneOff, Settings2, Users } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { porAcima } from '@/lib/noCanto'
import { cn } from '@/lib/utils'
import { AvatarNaChamada } from './AvatarNaChamada'
import { alternarMudo, destravarSom, sairDaChamada } from './chamada'
import { useChamada } from './estado'
import { PainelDaChamada } from './PainelDaChamada'

/** Onde escrever a mensagem e as ferramentas do mapa mental: a barra sobe para não ficar em cima. */
const OCUPAM_EMBAIXO = '.ms-escrever, .mm-pe > *, .mm-caixa-de-ferramentas'

/** Qualquer um destes libera o som que o navegador segurou. */
const EVENTOS_DE_INTERACAO = ['click', 'keydown', 'touchend'] as const

/**
 * A chamada em que a pessoa está, fixa embaixo da tela em todas as páginas. No PC mostra todo mundo; no celular, só o
 * microfone e quantos são, e o resto fica no painel.
 */
export function BarraDaChamada() {
  const { status, participantes, mudo, somBloqueado } = useChamada()
  const [aberto, setAberto] = useState(false)
  const barra = useRef<HTMLDivElement>(null)
  const pilula = useRef<HTMLDivElement>(null)
  const fechar = useCallback(() => setAberto(false), [])

  // Mede de novo de tempos em tempos: a página muda por baixo e a caixa de escrever cresce.
  useLayoutEffect(() => {
    const posicionar = () => {
      if (barra.current && pilula.current) porAcima(barra.current, OCUPAM_EMBAIXO, pilula.current)
    }
    posicionar()
    const id = window.setInterval(posicionar, 200)
    return () => window.clearInterval(id)
  }, [])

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

  const entrando = status === 'entrando'
  const alternarPainel = () => setAberto((a) => !a)

  return createPortal(
    <div ref={barra} className="voz-barra" role="region" aria-label="Chamada de voz">
      {aberto && !entrando && <PainelDaChamada barra={barra} onFechar={fechar} />}
      <div ref={pilula} className="voz-pilula">
        {entrando ? (
          <span className="voz-entrando" role="status">
            Entrando na chamada…
          </span>
        ) : (
          <>
            <button
              type="button"
              className="voz-pessoas"
              aria-expanded={aberto}
              aria-label={`Quem está na chamada: ${participantes.map((p) => p.name).join(', ')}`}
              title="Pessoas e volume"
              onClick={alternarPainel}
            >
              {participantes.map((p) => (
                <AvatarNaChamada key={p.peerId} pessoa={p} />
              ))}
              <span className="voz-quantos">
                <Users aria-hidden="true" size={18} strokeWidth={1.8} />
                {participantes.length}
              </span>
            </button>
            <button
              type="button"
              className={cn('voz-botao', mudo && 'mudo')}
              aria-pressed={mudo}
              aria-label={mudo ? 'Ligar o microfone' : 'Desligar o microfone'}
              title={mudo ? 'Ligar o microfone' : 'Desligar o microfone'}
              onClick={alternarMudo}
            >
              {mudo ? (
                <MicOff aria-hidden="true" size={18} strokeWidth={1.8} />
              ) : (
                <Mic aria-hidden="true" size={18} strokeWidth={1.8} />
              )}
            </button>
            <button
              type="button"
              className="voz-botao so-no-pc"
              aria-expanded={aberto}
              aria-label="Volume, microfone e saída de som"
              title="Volume, microfone e saída de som"
              onClick={alternarPainel}
            >
              <Settings2 aria-hidden="true" size={18} strokeWidth={1.8} />
            </button>
          </>
        )}
        <button
          type="button"
          className={cn('voz-botao sair', !entrando && 'so-no-pc')}
          aria-label="Sair da chamada"
          title="Sair da chamada"
          onClick={sairDaChamada}
        >
          <PhoneOff aria-hidden="true" size={18} strokeWidth={1.8} />
        </button>
      </div>
    </div>,
    document.body,
  )
}
