import { Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import {
  BUSCA_MAXIMA,
  BUSCA_MINIMA,
  useBuscaNasMensagens,
  type Conversa,
} from '@/lib/api/conversas'
import { quandoCurto, resumoDaMensagem } from './textos'

const ESPERA_MS = 300

interface BuscaNaConversaProps {
  conversa: Conversa
  meuId: string
  aoFechar: () => void
  aoIrPara: (mensagemId: string) => void
}

/** Buscar nas mensagens desta conversa: os resultados cobrem as mensagens até escolher um. */
export function BuscaNaConversa({ conversa, meuId, aoFechar, aoIrPara }: BuscaNaConversaProps) {
  const [texto, setTexto] = useState('')
  const [procurado, setProcurado] = useState('')
  const busca = useBuscaNasMensagens(conversa.id, procurado)
  const achadas = busca.data ?? []

  useEffect(() => {
    const espera = window.setTimeout(() => setProcurado(texto.trim()), ESPERA_MS)
    return () => window.clearTimeout(espera)
  }, [texto])

  return (
    <div className="ms-buscando" role="search" onKeyDown={(e) => e.key === 'Escape' && aoFechar()}>
      <div className="ms-buscando-campo">
        <Search aria-hidden="true" size={18} strokeWidth={1.8} />
        <input
          type="search"
          autoFocus
          aria-label="Buscar nas mensagens"
          placeholder="Buscar nas mensagens"
          maxLength={BUSCA_MAXIMA}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <button
          type="button"
          className="ms-icone"
          aria-label="Fechar a busca"
          title="Fechar a busca"
          onClick={aoFechar}
        >
          <X aria-hidden="true" size={20} strokeWidth={1.8} />
        </button>
      </div>
      <div className="ms-buscando-rola" aria-live="polite">
        {procurado.length < BUSCA_MINIMA ? (
          <p className="ms-nota">Escreva pelo menos {BUSCA_MINIMA} letras.</p>
        ) : busca.isError ? (
          <p className="ms-nota">
            Não deu para buscar.{' '}
            <button type="button" className="ms-texto" onClick={() => void busca.refetch()}>
              Tentar de novo
            </button>
          </p>
        ) : busca.isPending ? (
          <p className="ms-nota">Buscando…</p>
        ) : achadas.length === 0 ? (
          <p className="ms-nota">Nenhuma mensagem com esse texto.</p>
        ) : (
          <ul>
            {achadas.map((m) => (
              <li key={m.id}>
                <button type="button" className="ms-linha" onClick={() => aoIrPara(m.id)}>
                  <Avatar nome={m.author.name} url={m.author.avatarUrl} />
                  <span className="ms-linha-txt">
                    <span className="ms-linha-nome">
                      {m.author.userId === meuId ? 'Você' : m.author.name}
                    </span>
                    <span className="ms-achada">{resumoDaMensagem(m)}</span>
                  </span>
                  <span className="ms-linha-lado">{quandoCurto(m.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {busca.hasNextPage && (
          <button
            type="button"
            className="ms-botao ms-mais-achadas"
            disabled={busca.isFetchingNextPage}
            onClick={() => void busca.fetchNextPage()}
          >
            {busca.isFetchingNextPage ? 'Buscando…' : 'Mostrar mais'}
          </button>
        )}
      </div>
    </div>
  )
}
