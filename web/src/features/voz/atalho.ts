import { useEffect } from 'react'
import { alternarMudo } from './chamada'
import { usePreferenciasDeVoz, type Atalho } from './estado'

/** Estas o navegador e a página usam para andar e clicar. */
const RESERVADAS =
  /^(Tab|Enter|NumpadEnter|Space|Escape|Arrow.+|Backspace|Delete|CapsLock|Unidentified)?$/
const MODIFICADORES = ['Control', 'Alt', 'AltGraph', 'Shift', 'Meta', 'OS']

type Tecla = Pick<KeyboardEvent, 'code' | 'key' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>

/** O atalho que a pessoa acabou de apertar; null enquanto só há Ctrl, Alt… ou se a tecla não serve. */
export function atalhoDe(e: Tecla): Atalho | null {
  if (MODIFICADORES.includes(e.key) || RESERVADAS.test(e.code)) return null
  // Com Alt ou Ctrl o sistema pode trocar a letra: aí vale o nome da tecla.
  const letra = /^(Key|Digit)(.)$/.exec(e.code)?.[2]
  const partes = [
    e.ctrlKey && 'Ctrl',
    e.altKey && 'Alt',
    e.shiftKey && 'Shift',
    e.metaKey && (/Mac/.test(navigator.userAgent) ? 'Cmd' : 'Win'),
    letra ?? (e.key.length === 1 ? e.key.toUpperCase() : e.code),
  ]
  return {
    code: e.code,
    ctrl: e.ctrlKey,
    alt: e.altKey,
    shift: e.shiftKey,
    meta: e.metaKey,
    rotulo: partes.filter(Boolean).join(' + '),
  }
}

const CAMPO = 'input:not([type=range],[type=checkbox],[type=radio],[type=button]), textarea, select'

/** A pessoa está escrevendo: uma tecla que vira texto não é atalho. */
function escrevendo(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.altKey || e.metaKey || /^F\d+$/.test(e.code)) return false
  const alvo = e.target as HTMLElement
  return !!alvo.isContentEditable || !!alvo.matches?.(CAMPO)
}

/** Enquanto a janela está em uso, o atalho liga e desliga o microfone. */
export function useAtalhoDoMicrofone(janela: Window = window) {
  const atalho = usePreferenciasDeVoz((s) => s.atalhoDoMicrofone)
  useEffect(() => {
    if (!atalho) return
    const ouvir = (e: KeyboardEvent) => {
      if (
        e.code !== atalho.code ||
        e.ctrlKey !== atalho.ctrl ||
        e.altKey !== atalho.alt ||
        e.shiftKey !== atalho.shift ||
        e.metaKey !== atalho.meta ||
        escrevendo(e) ||
        // Escolhendo outro atalho nos ajustes.
        janela.document.activeElement?.hasAttribute('data-gravando')
      )
        return
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) void alternarMudo()
    }
    janela.addEventListener('keydown', ouvir, true)
    return () => janela.removeEventListener('keydown', ouvir, true)
  }, [atalho, janela])
}
