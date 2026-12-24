const FOLGA_PX = 12

/**
 * Deixa `alvo` (fixo) no `bottom` do CSS ou logo acima do que já estiver ali. `ocupam` são os seletores do que não pode
 * ficar embaixo dele, e `medido`, a parte dele que aparece (ele mesmo, se não for uma faixa da largura da tela).
 */
export function porAcima(alvo: HTMLElement, ocupam: string, medido: HTMLElement = alvo) {
  alvo.style.bottom = ''
  const { left, right } = medido.getBoundingClientRect()
  const altura = medido.offsetHeight
  const noCanto = parseFloat(getComputedStyle(alvo).bottom)
  let bottom = noCanto

  const ocupados = [...document.querySelectorAll(ocupam)]
    .filter((el) => el.checkVisibility({ visibilityProperty: true }))
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.height > 0 && r.left < right && r.right > left)
    .sort((a, b) => b.bottom - a.bottom)
  for (const r of ocupados) {
    const base = window.innerHeight - bottom
    if (r.top < base && r.bottom > base - altura) bottom = window.innerHeight - r.top + FOLGA_PX
  }
  if (bottom !== noCanto) alvo.style.bottom = `${bottom}px`
}
