/** O seletor do elemento marcado com `data-tour="..."`. */
export const seletorDoAlvo = (alvo: string) => `[data-tour="${alvo}"]`

/**
 * O elemento do alvo. Se houver mais de um (um para o PC e outro para o celular), vale o que aparece
 * na tela.
 */
export function acharAlvo(alvo: string): HTMLElement | null {
  const todos = [...document.querySelectorAll<HTMLElement>(seletorDoAlvo(alvo))]
  return todos.find(estaVisivel) ?? todos[0] ?? null
}

/** O elemento existe e aparece na tela (fora de `display: none`, `visibility: hidden` e sem tamanho). */
export function estaVisivel(el: Element | null): el is HTMLElement {
  if (!el) return false
  const caixa = el.getBoundingClientRect()
  const estilo = getComputedStyle(el)
  return (
    caixa.width > 4 &&
    caixa.height > 4 &&
    estilo.visibility !== 'hidden' &&
    estilo.display !== 'none'
  )
}

export const esperar = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms))

/** Espera o elemento aparecer (ele pode chegar com os dados ou depois de uma troca de aba). */
export async function esperarAlvo(alvo: string, ate = 1500): Promise<HTMLElement | null> {
  const limite = performance.now() + ate
  for (;;) {
    const el = acharAlvo(alvo)
    if (estaVisivel(el)) return el
    if (performance.now() >= limite) return null
    await esperar(60)
  }
}

/** Há um modal aberto (o `Modal` de `components/comum`): o tour nunca abre por cima dele. */
export const modalAberto = () => document.querySelector('.cv-fundo.aberta') !== null

/** A bandeja da mesa está aberta (`PainelDaBandeja`): o tour não abre sozinho junto com ela. */
export const bandejaAberta = () => document.getElementById('bandeja-da-mesa') !== null

const abasDoCelular = () => [
  ...document.querySelectorAll<HTMLElement>('[data-tour="ficha-abas"] [role="tab"]'),
]

/**
 * No celular, troca de aba até o alvo aparecer (cada ficha e cada variante tem as suas abas). No PC não há abas: não faz nada. Sem o alvo em nenhuma aba, o passo é pulado.
 */
export const irAteOAlvo = (alvo: string) => async () => {
  if (estaVisivel(acharAlvo(alvo))) return
  for (const aba of abasDoCelular()) {
    if (aba.getAttribute('aria-selected') !== 'true') {
      aba.click()
      await esperar(80)
    }
    if (await esperarAlvo(alvo, 250)) return
  }
}

/** No celular, volta para a primeira aba (é nela que está o "i" do passo das dicas). */
export async function irParaAPrimeiraAba() {
  const aba = abasDoCelular()[0]
  if (!aba || aba.getAttribute('aria-selected') === 'true') return
  aba.click()
  await esperar(80)
}
