export interface Aba {
  rotulo: string
  para: string
}

/** Abas do menu e do rodapé. */
export const ABAS: Aba[] = [
  { rotulo: 'Início', para: '/' },
  { rotulo: 'Campanhas', para: '/campanhas' },
  { rotulo: 'Oficina', para: '/oficina' },
  { rotulo: 'Taberna', para: '/taberna' },
  { rotulo: 'Agenda', para: '/agenda' },
]

export function abaAtiva(pathname: string): number {
  if (pathname === '/') return 0
  return ABAS.findIndex(
    (aba, i) => i > 0 && (pathname === aba.para || pathname.startsWith(`${aba.para}/`)),
  )
}
