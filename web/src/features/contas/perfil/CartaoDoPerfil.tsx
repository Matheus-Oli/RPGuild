import { BookOpen, Dices, MessageSquareQuote, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import { Marca } from '@/components/layout/Logo'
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
}

function Informacao({
  icone: Icone,
  rotulo,
  children,
}: {
  icone: LucideIcon
  rotulo: string
  children: ReactNode
}) {
  return (
    <div className="flex gap-3 border-t py-3">
      <Icone aria-hidden="true" size={18} strokeWidth={1.8} className="mt-0.5 flex-none" />
      <div className="min-w-0 flex-auto">
        <dt className="text-[14px] leading-5 text-muted-foreground">{rotulo}</dt>
        <dd className="m-0 text-[17px] leading-6 [overflow-wrap:anywhere] whitespace-pre-line">
          {children}
        </dd>
      </div>
    </div>
  )
}

const Vazio = ({ children }: { children: ReactNode }) => (
  <span className="text-muted-foreground">{children}</span>
)

/** Quem é a pessoa: a foto, o nome e o que ela conta sobre si. O mesmo no meu perfil e no dos outros. */
export function CartaoDoPerfil({ pessoa, meu, acoes }: CartaoDoPerfilProps) {
  const nomeRef = useTextoQueCabe<HTMLHeadingElement>(18)
  const sistemas = useSistemas()
  const favoritos = pessoa.favoriteSystems
    .map((slug) => sistemas.data?.find((s) => s.slug === slug)?.name)
    .filter((nome) => !!nome)
    .join(', ')
  const papel = pessoa.playsAs && nomeDeComoJoga(pessoa.playsAs)

  return (
    <>
      <div className="flex flex-col items-center gap-1 pb-5 text-center">
        <Avatar
          nome={pessoa.name || pessoa.nick}
          url={pessoa.avatarUrl}
          className="mb-2 size-40 border-[3px] border-papiro text-[42px] font-bold shadow-[0_0_0_2px_var(--azul-escuro)]"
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
      <dl className="m-0 flex flex-col">
        {(meu || pessoa.bio) && (
          <Informacao icone={MessageSquareQuote} rotulo="Sobre">
            {pessoa.bio ?? <Vazio>Conte um pouco sobre você.</Vazio>}
          </Informacao>
        )}
        {(meu || papel) && (
          <Informacao icone={Dices} rotulo="Costuma jogar como">
            {papel ?? <Vazio>Mestre, jogador ou os dois?</Vazio>}
          </Informacao>
        )}
        {(meu || favoritos) && (
          <Informacao icone={BookOpen} rotulo="Sistemas favoritos">
            {favoritos || <Vazio>Escolha os que você mais gosta.</Vazio>}
          </Informacao>
        )}
      </dl>
      {/* O que sobrar de altura fica em volta da logo. */}
      <div className="flex flex-auto items-center justify-center border-t pt-5">
        <Marca />
      </div>
    </>
  )
}
