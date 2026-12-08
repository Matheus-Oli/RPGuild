import { Bell } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { PainelDeNotificacoes } from '@/features/notificacoes/PainelDeNotificacoes'
import { useNaoLidas } from '@/lib/api/notificacoes'
import { useSessao } from '@/lib/api/session'
import { linkDeLogin } from '@/lib/rotas'
import { useEventoDoSininho } from '@/lib/tempo-real/sininho'

const CLASSE_DO_SINO =
  'menu-sino relative flex size-11 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-inherit'

interface SininhoProps {
  /** O sino do menu do celular (o painel se alinha de outro jeito). */
  celular?: boolean
}

/** O sino do menu: logado, o contador e o painel de notificações; deslogado, leva ao login. */
export function Sininho({ celular = false }: SininhoProps) {
  const logado = useSessao((s) => s.status === 'logado')
  const { pathname, search } = useLocation()

  if (!logado) {
    return (
      <Link
        to={linkDeLogin(pathname + search)}
        aria-label="Notificações"
        className={CLASSE_DO_SINO}
      >
        <Bell aria-hidden="true" size={22} strokeWidth={1.6} />
      </Link>
    )
  }
  return <SininhoLogado celular={celular} />
}

function SininhoLogado({ celular }: { celular: boolean }) {
  const naoLidas = useNaoLidas()
  const [aberto, setAberto] = useState(false)
  const [carregar, setCarregar] = useState(false)
  // Muda a cada notificação nova: remonta o ícone para a balançada recomeçar.
  const [balancos, setBalancos] = useState(0)
  const ancora = useRef<HTMLSpanElement>(null)
  const sino = useRef<HTMLButtonElement>(null)

  useEventoDoSininho('NotificationCreated', (notificacao) => {
    if (!notificacao.isRead) setBalancos((b) => b + 1)
  })

  // Clique fora e Esc fecham; com Esc, o foco volta ao sino.
  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent) => {
      if (!ancora.current?.contains(e.target as Node)) setAberto(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setAberto(false)
      sino.current?.focus()
    }
    window.addEventListener('pointerdown', fora, true)
    window.addEventListener('keydown', tecla)
    return () => {
      window.removeEventListener('pointerdown', fora, true)
      window.removeEventListener('keydown', tecla)
    }
  }, [aberto])

  const alternar = () => {
    setCarregar(true)
    setAberto((a) => !a)
  }

  return (
    <span ref={ancora} className="relative flex">
      <button
        ref={sino}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        aria-label={naoLidas > 0 ? `Notificações (${naoLidas} não lidas)` : 'Notificações'}
        onClick={alternar}
        className={CLASSE_DO_SINO}
      >
        <Bell
          key={balancos}
          aria-hidden="true"
          size={22}
          strokeWidth={1.6}
          className={balancos > 0 ? 'balanca' : undefined}
        />
        {naoLidas > 0 && <span className="np-badge">{naoLidas > 99 ? '99+' : naoLidas}</span>}
      </button>
      <PainelDeNotificacoes
        aberto={aberto}
        carregar={carregar}
        celular={celular}
        fechar={() => setAberto(false)}
      />
    </span>
  )
}
