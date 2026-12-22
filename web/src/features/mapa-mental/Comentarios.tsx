import { useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { AreaDeTexto } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  apagarComentario,
  chaveDosComentarios,
  COMENTARIO_MAXIMO,
  comentar,
  type ComentarioDoMapaMental,
} from '@/lib/api/mapasMentais'
import { useUsuario } from '@/lib/api/me'
import { avisar } from '@/lib/avisos'
import { quandoFoi } from '@/lib/datas'

export function Comentarios({
  campanhaId,
  mapaId,
  itemId,
  comentarios,
  podeComentar,
  mestre,
}: {
  campanhaId: string
  mapaId: string
  itemId: string
  comentarios: ComentarioDoMapaMental[]
  podeComentar: boolean
  mestre: boolean
}) {
  const queryClient = useQueryClient()
  const { usuario } = useUsuario()
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)

  const fazer = async (acao: () => Promise<unknown>) => {
    setEnviando(true)
    try {
      await acao()
      await queryClient.invalidateQueries({ queryKey: chaveDosComentarios(campanhaId, mapaId) })
      return true
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
      return false
    } finally {
      setEnviando(false)
    }
  }

  const enviar = async (e?: FormEvent) => {
    e?.preventDefault()
    if (enviando || !texto.trim()) return
    if (await fazer(() => comentar(campanhaId, mapaId, itemId, texto.trim()))) setTexto('')
  }

  return (
    <div className="grid gap-4">
      {comentarios.length > 0 ? (
        <ul className="mm-comentarios">
          {comentarios.map((c) => (
            <li key={c.id}>
              <p className="mm-comentario-de">
                <b>{c.authorName}</b> <time dateTime={c.createdAt}>{quandoFoi(c.createdAt)}</time>
              </p>
              <p className="mm-nota">{c.text}</p>
              {(mestre || (podeComentar && c.userId === usuario?.id)) && (
                <button
                  type="button"
                  className="mm-botao"
                  title="Apagar comentário"
                  aria-label={`Apagar comentário de ${c.authorName}`}
                  disabled={enviando}
                  onClick={() => void fazer(() => apagarComentario(campanhaId, mapaId, c.id))}
                >
                  <Trash2 aria-hidden="true" size={16} strokeWidth={1.8} />
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mm-nada">Ninguém comentou este item ainda.</p>
      )}
      {podeComentar && (
        <form className="grid justify-items-end gap-2" onSubmit={(e) => void enviar(e)}>
          <AreaDeTexto
            aria-label="Novo comentário"
            placeholder="Escreva para a mesa…"
            className="min-h-[76px]"
            value={texto}
            maxLength={COMENTARIO_MAXIMO}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void enviar()
            }}
          />
          <Button type="submit" size="linha" disabled={enviando || !texto.trim()}>
            COMENTAR
          </Button>
        </form>
      )}
    </div>
  )
}
