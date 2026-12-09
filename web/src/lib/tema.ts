import { create } from 'zustand'

/**
 * Modo claro/escuro. A escolha fica no navegador (localStorage "rpguild-tema").
 * O script no index.html aplica a classe "dark" no <html> antes do React subir, para a página
 * não piscar clara; aqui só mantemos a escolha e reaplicamos quando ela (ou o sistema) muda.
 */
export type EscolhaDoTema = 'claro' | 'escuro' | 'sistema'

const CHAVE = 'rpguild-tema'
const PADRAO: EscolhaDoTema = 'sistema'
const COR_DA_BARRA = { claro: '#e7dcd0', escuro: '#181410' } as const

const midiaEscura = () =>
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null

function lerEscolha(): EscolhaDoTema {
  try {
    const v = window.localStorage.getItem(CHAVE)
    return v === 'claro' || v === 'escuro' || v === 'sistema' ? v : PADRAO
  } catch {
    return PADRAO
  }
}

function gravarEscolha(escolha: EscolhaDoTema) {
  try {
    window.localStorage.setItem(CHAVE, escolha)
  } catch {
    // sem armazenamento: vale só nesta aba
  }
}

const resolver = (escolha: EscolhaDoTema): 'claro' | 'escuro' =>
  escolha === 'sistema' ? (midiaEscura()?.matches ? 'escuro' : 'claro') : escolha

function aplicar(tema: 'claro' | 'escuro') {
  const html = document.documentElement
  html.classList.toggle('dark', tema === 'escuro')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_DA_BARRA[tema])
}

interface TemaState {
  escolha: EscolhaDoTema
  /** O tema que está valendo agora (a escolha, ou o do sistema). */
  tema: 'claro' | 'escuro'
  escolher: (escolha: EscolhaDoTema) => void
  /** Troca entre claro e escuro (o botão do menu). */
  alternar: () => void
}

export const useTema = create<TemaState>()((set, get) => {
  const escolha = lerEscolha()
  const tema = resolver(escolha)
  aplicar(tema)

  midiaEscura()?.addEventListener('change', () => {
    if (get().escolha !== 'sistema') return
    const novo = resolver('sistema')
    aplicar(novo)
    set({ tema: novo })
  })

  // Outra aba trocou o tema: acompanha.
  window.addEventListener('storage', (e) => {
    if (e.key !== CHAVE) return
    const nova = lerEscolha()
    const novo = resolver(nova)
    aplicar(novo)
    set({ escolha: nova, tema: novo })
  })

  return {
    escolha,
    tema,
    escolher: (nova) => {
      gravarEscolha(nova)
      const novo = resolver(nova)
      aplicar(novo)
      set({ escolha: nova, tema: novo })
    },
    alternar: () => get().escolher(get().tema === 'escuro' ? 'claro' : 'escuro'),
  }
})
