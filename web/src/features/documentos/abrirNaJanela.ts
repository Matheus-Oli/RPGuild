import { createContext, useContext } from 'react'

/**
 * Dentro da janela de documentos da ficha, abrir um documento troca o conteúdo da janela em vez de
 * ir para a página dele. Fora dela (a página da campanha), o valor é null e a linha vira um link.
 */
export const AbrirDocumentoNaJanela = createContext<((documentoId: string) => void) | null>(null)

export const useAbrirDocumentoNaJanela = () => useContext(AbrirDocumentoNaJanela)
