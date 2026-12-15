import { Dices, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Rolagem } from '@/lib/api/rolagens'
import { cn } from '@/lib/utils'
import { Faces } from './Faces'
import { formulaDaRolagem, naturalDaRolagem, rotuloDoNatural, testeDaRolagem } from './regras'
import { resultadoDaRolagem } from './resultado'

/** Quanto tempo o alerta fica na tela; com o mouse em cima ele espera, e some um pouco depois. */
const ALERTA_MS = 5000
const DEPOIS_DO_MOUSE_MS = 2500

interface AlertaDaRolagemProps {
  rolagem: Rolagem | null
  onFechar: () => void
  /** Os botões do sistema para esta rolagem (forçar, gastar Sorte, invocar Trait ou Bond). */
  acoes?: (rolagem: Rolagem) => ReactNode
}

/**
 * O resultado da própria rolagem, embaixo e no meio da tela (como no protótipo): o teste, o
 * personagem, a fórmula final, os dados (descartados riscados) e o total, com destaque para o 20 e
 * o 1 naturais. Fecha sozinho em 5 s ou no clique.
 */
export function AlertaDaRolagem({ rolagem, onFechar, acoes }: AlertaDaRolagemProps) {
  // O conteúdo da última rolagem continua na tela enquanto o alerta some.
  const [ultima, setUltima] = useState(rolagem)
  if (rolagem && rolagem !== ultima) setUltima(rolagem)
  // Uma rolagem nova reinicia o tempo; a mesma rolagem alterada (Sorte gasta) só troca o conteúdo.
  const idDaRolagem = rolagem?.id ?? null
  const fechar = useRef(onFechar)
  const relogio = useRef(0)

  useEffect(() => {
    fechar.current = onFechar
  }, [onFechar])

  const contar = useCallback((ms: number) => {
    const acabar = () => {
      // Com uma janela aberta (forçar, Sorte, Trait, Bond) o alerta espera: ela sumiria junto.
      if (document.querySelector('.cv-fundo.aberta'))
        relogio.current = window.setTimeout(acabar, DEPOIS_DO_MOUSE_MS)
      else fechar.current()
    }
    window.clearTimeout(relogio.current)
    relogio.current = window.setTimeout(acabar, ms)
  }, [])

  useEffect(() => {
    if (!idDaRolagem) return
    contar(ALERTA_MS)
    return () => window.clearTimeout(relogio.current)
  }, [idDaRolagem, contar])

  const r = ultima
  const natural = r ? naturalDaRolagem(r) : null
  const resultado = r ? resultadoDaRolagem(r) : null
  return createPortal(
    <div
      className={cn(
        'rf-alerta',
        rolagem && 'visivel',
        natural === 20 && 'vinte',
        natural === 1 && 'um',
      )}
      role="status"
      aria-live="polite"
      onClick={() => rolagem && onFechar()}
      onMouseEnter={() => window.clearTimeout(relogio.current)}
      onMouseLeave={() => rolagem && contar(DEPOIS_DO_MOUSE_MS)}
    >
      {r && (
        <>
          <span className="rf-alerta-ico" aria-hidden="true">
            <Dices size={22} strokeWidth={1.8} />
          </span>
          <span className="rf-alerta-txt">
            <b>
              {testeDaRolagem(r)}
              {resultado ? '' : rotuloDoNatural(r, natural)}
            </b>
            {resultado && (
              <span className={cn('rf-alerta-nivel', resultado.classe)}>{resultado.texto}</span>
            )}
            <span className="rf-alerta-det">
              {r.character && <span>{r.character.name}</span>}
              <span className="num">{formulaDaRolagem(r)}</span>
            </span>
            <Faces rolagem={r} className="rf-alerta-faces" />
            {rolagem && acoes?.(r)}
          </span>
          <span className="rf-alerta-total num" aria-label={`Total ${r.total ?? ''}`}>
            {r.total ?? '—'}
          </span>
          <button
            type="button"
            className="rf-alerta-x"
            aria-label="Fechar resultado"
            tabIndex={rolagem ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation()
              onFechar()
            }}
          >
            <X aria-hidden="true" size={16} strokeWidth={2.2} />
          </button>
        </>
      )}
    </div>,
    document.body,
  )
}
