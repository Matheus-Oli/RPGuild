import { AlertTriangle, Check } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useAvisos } from '@/lib/avisos'
import { porAcima } from '@/lib/noCanto'
import { cn } from '@/lib/utils'

const DURACAO_MS = 3200
/** Com "Desfazer", o aviso espera mais para dar tempo de clicar. */
const DURACAO_COM_ACAO_MS = 6000

/** O que pode ocupar o canto de baixo da tela; o aviso só sobe quando ficaria em cima de um destes. */
const OCUPAM_O_CANTO = [
  '.botao-flutuante',
  '.botao-do-tour',
  '.yt-janela',
  '.voz-pilula',
  '.voz-painel',
  '.camp-barra',
  '.pf-barra-salvar.ativa',
  '.ms-escrever',
  '.mm-pe > *',
  '.mm-caixa-de-ferramentas',
].join(',')

/** Aviso que aparece no canto da tela e some sozinho (fica no layout, vale para todas as telas). */
export function AvisoFlutuante() {
  const texto = useAvisos((s) => s.texto)
  const tom = useAvisos((s) => s.tom)
  const acao = useAvisos((s) => s.acao)
  const id = useAvisos((s) => s.id)
  const fechar = useAvisos((s) => s.fechar)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!texto) return
    const t = window.setTimeout(fechar, acao ? DURACAO_COM_ACAO_MS : DURACAO_MS)
    return () => window.clearTimeout(t)
  }, [texto, acao, id, fechar])

  // Mede de novo enquanto está na tela: um botão ou uma barra pode sair ou entrar nesse tempo.
  useLayoutEffect(() => {
    const aviso = ref.current
    if (!aviso) return
    porAcima(aviso, OCUPAM_O_CANTO)
    const t = window.setInterval(() => porAcima(aviso, OCUPAM_O_CANTO), 200)
    return () => window.clearInterval(t)
  }, [texto, id])

  if (!texto) return null

  return (
    <div
      key={id}
      ref={ref}
      role="status"
      className={cn(
        'aviso-flutuante fixed right-4 left-4 z-[61] flex items-center gap-2.5 rounded-[12px] border bg-papiro px-[18px] py-3.5 shadow-card sm:left-auto',
        tom === 'erro' ? 'border-vinho text-vinho' : 'border-azul-escuro text-azul-escuro',
      )}
    >
      {tom === 'erro' ? (
        <AlertTriangle aria-hidden="true" size={18} strokeWidth={2} className="flex-none" />
      ) : (
        <Check aria-hidden="true" size={18} strokeWidth={2.2} className="flex-none" />
      )}
      <span>{texto}</span>
      {acao && (
        <button
          type="button"
          className="-my-1 ml-1 h-8 flex-none cursor-pointer rounded-[10px] px-2.5 font-semibold underline underline-offset-3 hover:bg-azul-escuro/10"
          onClick={() => {
            acao.aoClicar()
            fechar()
          }}
        >
          {acao.rotulo}
        </button>
      )}
    </div>
  )
}
