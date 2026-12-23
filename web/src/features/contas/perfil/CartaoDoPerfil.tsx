import type { ReactNode } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import { useTextoQueCabe } from '@/features/fichas/componentes/useTextoQueCabe'
import { useSistemas } from '@/lib/api/campanhas'
import type { Apresentacao } from '@/lib/api/me'
import { mesEAno } from '@/lib/datas'
import { nomeDeComoJoga } from './comoJoga'

interface CartaoDoPerfilProps {
  pessoa: Apresentacao & {
    name: string
    nick: string
    avatarUrl: string | null
    memberSince: string
  }
  /** No próprio perfil, o que está vazio aparece com um convite; no de outra pessoa, some. */
  meu?: boolean
  /** Embaixo do nome (mensagem e amizade). */
  acoes?: ReactNode
  /** No pé do cartão. */
  rodape?: ReactNode
}

function Informacao({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-auto flex-col justify-center gap-1.5 border-t py-4">
      <dt className="text-[14px] leading-4 text-muted-foreground">{rotulo}</dt>
      <dd className="m-0 text-[18px] leading-[26px] break-words whitespace-pre-line">{children}</dd>
    </div>
  )
}

const Vazio = ({ children }: { children: ReactNode }) => (
  <span className="text-[16px] text-muted-foreground">{children}</span>
)

/** Quem é a pessoa: a foto, o nome e o que ela conta sobre si. O mesmo no meu perfil e no dos outros. */
export function CartaoDoPerfil({ pessoa, meu, acoes, rodape }: CartaoDoPerfilProps) {
  const nomeRef = useTextoQueCabe<HTMLHeadingElement>(18)
  const sistemas = useSistemas()
  const favoritos = pessoa.favoriteSystems
    .map((slug) => sistemas.data?.find((s) => s.slug === slug)?.name)
    .filter((nome) => !!nome)
    .join(', ')
  const papel = pessoa.playsAs && nomeDeComoJoga(pessoa.playsAs)

  return (
    <>
      <div className="flex flex-col items-center gap-1.5 pb-6 text-center">
        <Avatar
          nome={pessoa.name || pessoa.nick}
          url={pessoa.avatarUrl}
          className="mb-3 size-36 border-[3px] border-papiro text-[42px] font-bold shadow-[0_0_0_2px_var(--azul-escuro)]"
        />
        <h2
          ref={nomeRef}
          className="m-0 w-full font-cinzel text-[28px] leading-[1.3] font-bold break-words"
        >
          {pessoa.name}
        </h2>
        <span className="max-w-full text-[17px] break-words text-muted-foreground">
          @{pessoa.nick}
        </span>
        {pessoa.memberSince && (
          <span className="text-[15px] leading-5 text-muted-foreground">
            No RPGuild desde {mesEAno(pessoa.memberSince)}
          </span>
        )}
      </div>
      {acoes}
      <dl className="m-0 flex flex-auto flex-col">
        {(meu || pessoa.bio) && (
          <Informacao rotulo="Sobre">
            {pessoa.bio ?? <Vazio>Conte um pouco sobre você.</Vazio>}
          </Informacao>
        )}
        {(meu || papel) && (
          <Informacao rotulo="Costuma jogar como">
            {papel ?? <Vazio>Mestre, jogador ou os dois?</Vazio>}
          </Informacao>
        )}
        {(meu || favoritos) && (
          <Informacao rotulo="Sistemas favoritos">
            {favoritos || <Vazio>Escolha os que você mais gosta.</Vazio>}
          </Informacao>
        )}
      </dl>
      {rodape}
    </>
  )
}
