import { HeadphoneOff, MicOff, Minimize2, Settings2 } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import type { Participante } from '@/lib/api/chamada'
import { cn } from '@/lib/utils'
import { AjustesDeSom } from './AjustesDeSom'
import { useCoresDaChamada } from './cores'
import { BotaoDeSair, BotaoDoFone, BotaoDoMicrofone } from './Controles'
import { expandirChamada, useChamada } from './estado'
import { VolumeDaPessoa } from './VolumeDaPessoa'

/** A chamada na tela inteira: um bloco por pessoa e os controles embaixo. Minimizar deixa a miniatura. */
export function TelaDaChamada() {
  const { status, campanha, participantes, meuPeerId, semMicrofone, somBloqueado } = useChamada()
  const [ajustes, setAjustes] = useState(false)
  const cores = useCoresDaChamada(campanha?.id, participantes)
  const tela = useRef<HTMLDivElement>(null)

  // O foco volta para a tela: o que estava em foco saiu, e o Esc seguinte precisa chegar aqui.
  const fecharAjustes = () => {
    setAjustes(false)
    tela.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null
    tela.current?.focus({ preventScroll: true })
    document.documentElement.classList.add('travado')
    return () => {
      document.documentElement.classList.remove('travado')
      antes?.focus?.({ preventScroll: true })
    }
  }, [])

  return createPortal(
    <div
      ref={tela}
      className="voz-tela voz-escuro"
      role="dialog"
      aria-modal="true"
      aria-label="Chamada de voz"
      tabIndex={-1}
      onKeyDown={(e) => {
        // O Esc que fecha o volume de alguém não fecha a tela.
        if (e.key !== 'Escape' || e.defaultPrevented) return
        if (ajustes) fecharAjustes()
        else expandirChamada(false)
      }}
    >
      <header className="voz-tela-cab">
        <Link
          to={`/campanhas/${campanha?.id}#sec-chat`}
          className="voz-corta voz-tela-campanha"
          title={campanha?.name}
          onClick={() => expandirChamada(false)}
        >
          {campanha?.name}
        </Link>
        <button
          type="button"
          className="voz-botao"
          aria-label="Minimizar a chamada"
          title="Minimizar (a chamada continua)"
          onClick={() => expandirChamada(false)}
        >
          <Minimize2 aria-hidden="true" size={20} strokeWidth={1.8} />
        </button>
      </header>
      {status === 'entrando' ? (
        <p className="voz-tela-entrando" role="status">
          Entrando na chamada…
        </p>
      ) : (
        <ul
          className="voz-blocos"
          style={{ '--colunas': Math.ceil(Math.sqrt(participantes.length)) } as CSSProperties}
        >
          {participantes.map((p) => (
            <Bloco
              key={p.peerId}
              pessoa={p}
              cor={cores[p.userId]}
              euMesmo={p.peerId === meuPeerId}
            />
          ))}
        </ul>
      )}
      {(semMicrofone || somBloqueado) && (
        <p className="voz-tela-aviso" role="status">
          {somBloqueado
            ? 'O navegador segurou o som: clique em qualquer lugar para ouvir.'
            : 'Você está só ouvindo. Libere o microfone no navegador e toque no botão dele.'}
        </p>
      )}
      <footer className="voz-tela-rodape">
        {ajustes && <AjustesDeSom onFechar={fecharAjustes} />}
        <div className="voz-tela-controles">
          <BotaoDoMicrofone />
          <BotaoDoFone />
          <button
            type="button"
            className="voz-botao"
            aria-expanded={ajustes}
            aria-label="Microfone e saída de som"
            title="Microfone e saída de som"
            onClick={() => setAjustes((a) => !a)}
          >
            <Settings2 aria-hidden="true" size={20} strokeWidth={1.8} />
          </button>
          <BotaoDeSair />
        </div>
      </footer>
    </div>,
    document.body,
  )
}

/** Uma pessoa, na cor dela: o avatar grande, o contorno enquanto fala e o nome (os dois abrem o perfil) e, nos outros, o volume ao clicar no resto. */
function Bloco({ pessoa, cor, euMesmo }: { pessoa: Participante; cor: string; euMesmo: boolean }) {
  const falando = useChamada((s) => s.falando.has(pessoa.peerId))
  const ligacao = useChamada((s) => s.ligacoes[pessoa.peerId])
  const espera =
    ligacao === 'sem-conexao'
      ? 'Sem conexão. Tentando de novo…'
      : ligacao === 'ligando'
        ? 'Ligando…'
        : null

  return (
    <li
      className={cn('voz-bloco', falando && 'falando', espera && 'esperando')}
      style={{ '--cor': cor } as CSSProperties}
    >
      <LinkDaPessoa foto nick={pessoa.nick} onClick={() => expandirChamada(false)}>
        <Avatar nome={pessoa.name} url={pessoa.avatarUrl} className="voz-bloco-avatar" />
      </LinkDaPessoa>
      {espera && <span className="voz-bloco-espera">{espera}</span>}
      <div className="voz-bloco-pe">
        <span className="voz-bloco-nome" title={pessoa.name}>
          {pessoa.deafened && (
            <HeadphoneOff
              aria-label="Fone desligado"
              size={15}
              strokeWidth={2}
              className="flex-none"
            />
          )}
          {pessoa.muted && (
            <MicOff
              aria-label="Microfone desligado"
              size={15}
              strokeWidth={2}
              className="flex-none"
            />
          )}
          <LinkDaPessoa
            nick={pessoa.nick}
            className="voz-corta font-bold"
            onClick={() => expandirChamada(false)}
          >
            {euMesmo ? 'Você' : pessoa.name}
          </LinkDaPessoa>
        </span>
        {!euMesmo && <VolumeDaPessoa pessoa={pessoa} className="voz-escuro" />}
      </div>
    </li>
  )
}
