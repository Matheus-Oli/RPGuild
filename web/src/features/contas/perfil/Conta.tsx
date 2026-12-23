import { KeyRound, LogOut, Mail, Trash2, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { useSair } from '@/lib/api/auth'
import type { Perfil } from '@/lib/api/me'
import { cn } from '@/lib/utils'
import { FormularioDaSenha } from './FormularioDaSenha'
import { FormularioDeExcluir } from './FormularioDeExcluir'
import { FormularioDoEmail } from './FormularioDoEmail'
import { Grupo } from './Grupo'

type Aberto = 'email' | 'senha' | 'excluir' | null

/** E-mail, senha, sair e excluir; cada formulário abre num modal. */
export function Conta({ usuario, className }: { usuario: Perfil; className?: string }) {
  const sair = useSair()
  const [aberto, setAberto] = useState<Aberto>(null)
  const { hasPassword: temSenha } = usuario
  const fechar = () => setAberto(null)

  return (
    <Grupo titulo="Conta" className={className}>
      <Linha icone={Mail} titulo="E-mail" detalhe={usuario.email}>
        <button type="button" className="pf-link" onClick={() => setAberto('email')}>
          Trocar<span className="sr-only"> o e-mail</span>
        </button>
      </Linha>
      <Linha
        icone={KeyRound}
        titulo="Senha"
        detalhe={temSenha ? undefined : 'Você entra pelo Google.'}
      >
        <button type="button" className="pf-link" onClick={() => setAberto('senha')}>
          {temSenha ? 'Trocar' : 'Definir'}
          <span className="sr-only"> a senha</span>
        </button>
      </Linha>
      <LinhaDeAcao icone={LogOut} onClick={() => void sair()}>
        Sair da conta
      </LinhaDeAcao>
      <LinhaDeAcao icone={Trash2} onClick={() => setAberto('excluir')}>
        Excluir conta
      </LinhaDeAcao>

      <Janela
        id="pf-janela-email"
        aberta={aberto === 'email'}
        onFechar={fechar}
        titulo="Trocar e-mail"
        texto="Usado para entrar, recuperar a senha e receber os lembretes das sessões."
      >
        {temSenha ? (
          <FormularioDoEmail onFechar={fechar} />
        ) : (
          <p className="m-0">
            Para trocar o e-mail,{' '}
            <button type="button" className="pf-link" onClick={() => setAberto('senha')}>
              defina uma senha
            </button>{' '}
            antes. Sua conta Google continua ligada depois da troca.
          </p>
        )}
      </Janela>
      <Janela
        id="pf-janela-senha"
        aberta={aberto === 'senha'}
        onFechar={fechar}
        titulo={temSenha ? 'Trocar senha' : 'Definir senha'}
        texto={
          temSenha
            ? 'Você recebe um e-mail sempre que a senha mudar.'
            : 'Você entra pelo Google. Com uma senha, entra também com e-mail e senha.'
        }
      >
        <FormularioDaSenha key={String(temSenha)} usuario={usuario} onFechar={fechar} />
      </Janela>
      <Janela
        id="pf-janela-excluir"
        aberta={aberto === 'excluir'}
        onFechar={fechar}
        titulo="Excluir conta"
        texto="Apaga seu perfil, suas fichas e documentos, e não dá para desfazer. Campanhas em que você é mestre precisam ser excluídas antes."
        perigo
      >
        <FormularioDeExcluir
          key={String(temSenha)}
          usuario={usuario}
          onDefinirSenha={() => setAberto('senha')}
        />
      </Janela>
    </Grupo>
  )
}

function Linha({
  icone: Icone,
  titulo,
  detalhe,
  children,
}: {
  icone: LucideIcon
  titulo: string
  detalhe?: string
  children: ReactNode
}) {
  return (
    <div className="flex min-h-[52px] items-center gap-3 border-t py-2">
      <Icone aria-hidden="true" size={18} strokeWidth={1.8} className="flex-none" />
      <span className="flex min-w-0 flex-auto flex-col">
        <b className="font-semibold">{titulo}</b>
        {detalhe && (
          <span className="text-[15px] leading-5 [overflow-wrap:anywhere] text-muted-foreground">
            {detalhe}
          </span>
        )}
      </span>
      {children}
    </div>
  )
}

function LinhaDeAcao({
  icone: Icone,
  onClick,
  children,
}: {
  icone: LucideIcon
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[52px] w-full cursor-pointer items-center gap-3 border-0 border-t border-solid border-border bg-transparent px-0 py-2 text-left font-[inherit] text-[length:inherit] font-semibold text-vinho underline-offset-2 hover:underline"
    >
      <Icone aria-hidden="true" size={18} strokeWidth={1.8} className="flex-none" />
      {children}
    </button>
  )
}

function Janela({
  id,
  aberta,
  onFechar,
  titulo,
  texto,
  perigo,
  children,
}: {
  id: string
  aberta: boolean
  onFechar: () => void
  titulo: string
  texto: string
  perigo?: boolean
  children: ReactNode
}) {
  return (
    <Modal
      aberto={aberta}
      onFechar={onFechar}
      rotuloId={`${id}-titulo`}
      className={cn('max-w-[480px]', perigo && 'border-vinho')}
    >
      <FecharModal onClick={onFechar} />
      <AreaDeRolagem>
        <div className="flex flex-col gap-5 p-7 max-lg:p-5">
          <div className="flex flex-col gap-1.5">
            <h2
              id={`${id}-titulo`}
              className={cn(
                'm-0 pr-10 font-cinzel text-[21px] leading-7 font-bold',
                perigo && 'text-vinho',
              )}
            >
              {titulo}
            </h2>
            <span className="text-[15px] leading-5 text-muted-foreground">{texto}</span>
          </div>
          {children}
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
