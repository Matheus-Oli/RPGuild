import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { cn } from '@/lib/utils'
import type { Participante } from '@/lib/api/chamada'
import { AvatarNaChamada } from './AvatarNaChamada'
import { useCoresDaChamada } from './cores'
import { useChamada } from './estado'

/** Quem está na chamada, um embaixo do outro: apagado em silêncio, aceso enquanto fala. */
export function ListaDaChamada() {
  const { status, campanha, participantes } = useChamada()
  const cores = useCoresDaChamada(campanha?.id, participantes)
  if (status === 'entrando')
    return (
      <span className="voz-nome" role="status">
        Entrando na chamada…
      </span>
    )
  return (
    <ul className={cn('voz-lista', participantes.length > 4 && 'muitos')}>
      {participantes.map((p) => (
        <Pessoa key={p.peerId} pessoa={p} cor={cores[p.userId]} />
      ))}
    </ul>
  )
}

/** Na janelinha por cima dos outros programas, o perfil abre na aba do site: traz ela para a frente. */
const mostrarOSite = () => window.focus()

function Pessoa({ pessoa, cor }: { pessoa: Participante; cor: string }) {
  const falando = useChamada((s) => s.falando.has(pessoa.peerId))
  return (
    <li className={cn('voz-pessoa', falando && 'falando')}>
      <LinkDaPessoa foto nick={pessoa.nick} onClick={mostrarOSite}>
        <AvatarNaChamada pessoa={pessoa} cor={cor} />
      </LinkDaPessoa>
      <LinkDaPessoa nick={pessoa.nick} className="voz-nome voz-corta" onClick={mostrarOSite}>
        {pessoa.name}
      </LinkDaPessoa>
    </li>
  )
}
