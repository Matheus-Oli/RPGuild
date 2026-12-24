import { useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import {
  apagarMensagem,
  marcarApagada,
  type Envio,
  type FotoDaMensagem,
  type Mensagem,
} from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { linkDoPerfil } from '@/lib/api/usuarios'
import { avisar } from '@/lib/avisos'
import { horaDaRolagem } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { comLinks } from './textos'

function Foto({ url, width, height }: FotoDaMensagem) {
  return <img src={url} width={width} height={height} alt="Foto" className="ms-foto" />
}

interface BolhaDaMensagemProps {
  conversaId: string
  mensagem: Mensagem
  minha: boolean
  /** No grupo, o nome e a foto de quem escreveu. */
  comAutor: boolean
  /** Continua a mensagem de cima (mesma pessoa, logo em seguida). */
  junta: boolean
  leitura: string | null
  /** No grupo e na campanha, a cor de quem escreveu. */
  cor?: string
}

export function BolhaDaMensagem({
  conversaId,
  mensagem,
  minha,
  comAutor,
  junta,
  leitura,
  cor,
}: BolhaDaMensagemProps) {
  const queryClient = useQueryClient()
  // No toque não há hover: tocar na própria mensagem mostra a lixeira.
  const [tocada, setTocada] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const { author } = mensagem

  const apagar = async () => {
    setConfirmando(false)
    try {
      await apagarMensagem(conversaId, mensagem.id)
      marcarApagada(queryClient, conversaId, mensagem.id)
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
    }
  }

  return (
    <div
      className={cn(
        'ms-msg',
        minha && 'ms-minha',
        junta && 'ms-junta',
        tocada && 'ms-tocada',
        cor && 'ms-colorida',
      )}
      style={cor ? ({ '--cor': cor } as CSSProperties) : undefined}
    >
      {comAutor && !minha && (
        <span className="ms-msg-av">
          {!junta && (
            <Avatar nome={author.name} url={author.avatarUrl} className="size-8 text-xs" />
          )}
        </span>
      )}
      <div className="ms-msg-col">
        {comAutor && !minha && !junta && (
          <Link to={linkDoPerfil(author.nick)} className="ms-msg-autor">
            {author.name}
          </Link>
        )}
        <div className="ms-msg-linha">
          {minha && !mensagem.isDeleted && !confirmando && (
            <button
              type="button"
              className="ms-icone ms-apagar"
              aria-label="Apagar mensagem"
              title="Apagar"
              onClick={() => setConfirmando(true)}
            >
              <Trash2 aria-hidden="true" size={16} strokeWidth={1.8} />
            </button>
          )}
          <div
            className={cn(
              'ms-bolha',
              mensagem.isDeleted && 'ms-apagada',
              mensagem.image && 'ms-com-foto',
            )}
            onClick={minha ? () => setTocada((t) => !t) : undefined}
          >
            {mensagem.image && (
              <a
                href={mensagem.image.url}
                target="_blank"
                rel="noopener noreferrer"
                title="Ver inteira"
              >
                <Foto {...mensagem.image} />
              </a>
            )}
            <span className="ms-texto-da-msg">
              {mensagem.isDeleted ? 'Mensagem apagada' : comLinks(mensagem.text)}
            </span>
            <time dateTime={mensagem.createdAt}>{horaDaRolagem(mensagem.createdAt)}</time>
          </div>
        </div>
        {confirmando && (
          <div className="ms-pergunta" role="group" aria-label="Apagar para todos?">
            <span>Apagar para todos?</span>
            <button type="button" className="ms-texto ms-perigo" onClick={() => void apagar()}>
              Apagar
            </button>
            <button
              type="button"
              className="ms-texto"
              autoFocus
              onClick={() => setConfirmando(false)}
            >
              Cancelar
            </button>
          </div>
        )}
        {leitura && <span className="ms-leitura">{leitura}</span>}
      </div>
    </div>
  )
}

interface BolhaDoEnvioProps {
  envio: Envio
  aoTentar: () => void
  aoDesistir: () => void
}

/** A mensagem que ainda está indo (ou que não foi, com o motivo). */
export function BolhaDoEnvio({ envio, aoTentar, aoDesistir }: BolhaDoEnvioProps) {
  return (
    <div className="ms-msg ms-minha">
      <div className="ms-msg-col">
        <div
          className={cn('ms-bolha ms-indo', envio.erro && 'ms-falhou', envio.foto && 'ms-com-foto')}
        >
          {envio.foto && (
            <Foto url={envio.foto.url} width={envio.foto.width} height={envio.foto.height} />
          )}
          <span className="ms-texto-da-msg">{envio.texto}</span>
        </div>
        {envio.erro ? (
          <div className="ms-pergunta" role="alert">
            <span>Não foi enviada. {envio.erro}</span>
            <button type="button" className="ms-texto" onClick={aoTentar}>
              Tentar de novo
            </button>
            <button type="button" className="ms-texto" onClick={aoDesistir}>
              Descartar
            </button>
          </div>
        ) : (
          <span className="ms-leitura">Enviando…</span>
        )}
      </div>
    </div>
  )
}
