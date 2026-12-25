import { Bookmark, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { CartaoDaCriacao } from '@/features/homebrew/CartaoDaCriacao'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  atualizarSalvo,
  comoCriacao,
  linkDaOficina,
  tirarDosSalvos,
  useRecarregarOficina,
  type ItemSalvo,
} from '@/lib/api/oficina'
import { avisar } from '@/lib/avisos'
import { sistemaETipo, tipoDoItem, useFiltroDaLista } from './filtros'

function PeDaSalva({ salva }: { salva: ItemSalvo }) {
  const recarregar = useRecarregarOficina()
  const [enviando, setEnviando] = useState(false)

  const agir = async (acao: () => Promise<void>, aviso: string) => {
    setEnviando(true)
    try {
      await acao()
      await recarregar()
      avisar(aviso)
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <span className="hb-estado flex-[1_1_160px]">
        {salva.hasUpdate
          ? 'O autor mudou esta criação. A sua cópia é a de antes.'
          : salva.deleted && 'O autor apagou. A sua cópia continua.'}
      </span>
      <span className="flex flex-wrap gap-2">
        {salva.hasUpdate && (
          <Button
            type="button"
            size="linha"
            disabled={enviando}
            onClick={() => void agir(() => atualizarSalvo(salva.id), `${salva.name} atualizada.`)}
          >
            <RefreshCw aria-hidden="true" size={14} strokeWidth={1.8} /> ATUALIZAR
          </Button>
        )}
        <Button
          type="button"
          size="linha"
          aria-pressed
          aria-label={`Tirar das salvas: ${salva.name}`}
          title="Tirar das salvas"
          disabled={enviando}
          onClick={() =>
            void agir(() => tirarDosSalvos(salva.id), `${salva.name} saiu das suas salvas.`)
          }
        >
          <Bookmark aria-hidden="true" size={15} strokeWidth={1.8} fill="currentColor" /> SALVA
        </Button>
      </span>
    </>
  )
}

/** As cópias do que salvei dos outros. */
export function CriacoesSalvas({ salvas }: { salvas: ItemSalvo[] }) {
  // As que mudaram primeiro: é por elas que o aviso traz a pessoa aqui.
  const ordem = [...salvas].sort((a, b) => Number(b.hasUpdate) - Number(a.hasUpdate))
  const { pilulas, lista } = useFiltroDaLista(ordem)

  if (!salvas.length) {
    return (
      <p className="m-0 text-muted-foreground">
        Nada salvo ainda. Abra a oficina no perfil de alguém, ou um link que te mandarem, e use
        SALVAR.
      </p>
    )
  }
  return (
    <>
      <div className="flex flex-col gap-3">{pilulas}</div>
      <ul className="mm-lista">
        {lista.map((s) => {
          const tipo = tipoDoItem(s)
          return (
            tipo && (
              <CartaoDaCriacao
                key={s.id}
                criacao={comoCriacao(s)}
                tipo={tipo}
                subtitulo={
                  <span>
                    {sistemaETipo(s)}
                    {s.author && (
                      <>
                        {' · de '}
                        <Link to={linkDaOficina(s.author.nick)} className="text-azul-escuro">
                          {s.author.name}
                        </Link>
                      </>
                    )}
                  </span>
                }
              >
                <PeDaSalva salva={s} />
              </CartaoDaCriacao>
            )
          )
        })}
      </ul>
    </>
  )
}
