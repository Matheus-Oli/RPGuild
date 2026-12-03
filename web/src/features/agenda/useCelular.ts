import { useSyncExternalStore } from 'react'

/** O mesmo corte do menu: abaixo de 1024 px, a Agenda usa o layout do celular. */
const CELULAR = '(max-width: 1023.98px)'

function assinar(avisar: () => void) {
  const media = window.matchMedia(CELULAR)
  media.addEventListener('change', avisar)
  return () => media.removeEventListener('change', avisar)
}

const agora = () => window.matchMedia(CELULAR).matches

/** Se a tela está no tamanho do celular (muda junto com a janela). */
export function useCelular(): boolean {
  return useSyncExternalStore(assinar, agora, () => false)
}
