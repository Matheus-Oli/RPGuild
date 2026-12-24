import { flushSync } from 'react-dom'
import { create } from 'zustand'
import { reduzMovimento } from './movimento'

/**
 * Modo claro/escuro. Começa sempre no claro; o escuro só vale para quem escolher no botão do menu.
 * A escolha fica no navegador (localStorage "rpguild-tema"). O script no index.html aplica a classe
 * "dark" no <html> antes do React subir, para a página não piscar clara.
 */
export type Tema = 'claro' | 'escuro'

const CHAVE = 'rpguild-tema'
const COR_DA_BARRA: Record<Tema, string> = { claro: '#e7dcd0', escuro: '#181410' }

function lerTema(): Tema {
  try {
    return window.localStorage.getItem(CHAVE) === 'escuro' ? 'escuro' : 'claro'
  } catch {
    return 'claro'
  }
}

function gravarTema(tema: Tema) {
  try {
    window.localStorage.setItem(CHAVE, tema)
  } catch {
    // sem armazenamento: vale só nesta aba
  }
}

function aplicar(tema: Tema) {
  document.documentElement.classList.toggle('dark', tema === 'escuro')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_DA_BARRA[tema])
}

interface TemaState {
  tema: Tema
  escolher: (tema: Tema) => void
  /** Troca entre claro e escuro. A cor nova se abre em círculo a partir do botão (ou do meio da tela). */
  alternar: (botao?: Element) => void
}

/** Abre a cor nova em círculo por cima da antiga. Sem suporte no navegador, ou com menos movimento, troca direto. */
function comCirculo(trocar: () => void, botao?: Element) {
  if (!document.startViewTransition || reduzMovimento()) return trocar()
  const r = botao?.getBoundingClientRect()
  const x = r ? r.left + r.width / 2 : window.innerWidth / 2
  const y = r ? r.top + r.height / 2 : window.innerHeight / 2
  const raio = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const raiz = document.documentElement
  raiz.classList.add('trocando-tema')
  const transicao = document.startViewTransition(() => flushSync(trocar))
  transicao.ready
    .then(() =>
      raiz.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'ease-in-out', fill: 'both', pseudoElement: '::view-transition-new(root)' },
      ),
    )
    .catch(() => {}) // transição pulada (outra começou por cima): a cor já trocou
  void transicao.finished.finally(() => raiz.classList.remove('trocando-tema'))
}

const noNavegador = typeof window !== 'undefined'

export const useTema = create<TemaState>()((set, get) => {
  // No pré-render (build) não há navegador: começa no claro e não mexe no documento.
  if (!noNavegador) {
    return { tema: 'claro', escolher: () => {}, alternar: () => {} }
  }

  const tema = lerTema()
  aplicar(tema)

  // Outra aba trocou o tema: acompanha.
  window.addEventListener('storage', (e) => {
    if (e.key !== CHAVE) return
    const novo = lerTema()
    aplicar(novo)
    set({ tema: novo })
  })

  return {
    tema,
    escolher: (novo) => {
      gravarTema(novo)
      aplicar(novo)
      set({ tema: novo })
    },
    alternar: (botao) =>
      comCirculo(() => get().escolher(get().tema === 'escuro' ? 'claro' : 'escuro'), botao),
  }
})
