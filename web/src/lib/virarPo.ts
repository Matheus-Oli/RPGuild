import { reduzMovimento } from './movimento'

/** Pedaços em que a linha se desfaz e o tamanho de cada grão, em px. */
const PEDACOS = 28
const GRAO = 3
const FECHAR_MS = 330

/** Fecha a altura da linha até zero. */
function fecharAltura(li: HTMLElement, altura: number): Promise<void> {
  li.style.transition = `height ${FECHAR_MS / 1000}s cubic-bezier(.215,.61,.355,1)`
  li.style.height = `${altura}px`
  void li.offsetHeight
  li.style.height = '0px'
  return new Promise((pronto) => window.setTimeout(pronto, FECHAR_MS))
}

/**
 * O efeito do protótipo para a linha que sai da lista: ela se desfaz em grãos que voam para cima
 * e a altura fecha. Resolve quando a linha já está fechada; aí quem chamou tira o item da lista.
 * Com menos movimento, a linha só some.
 */
export function virarPo(li: HTMLElement | null): Promise<void> {
  if (!li) return Promise.resolve()
  const r = li.getBoundingClientRect()
  const w = Math.max(1, Math.round(r.width))
  const h = Math.max(1, Math.round(r.height))

  if (reduzMovimento() || !li.animate) {
    li.style.transition = 'opacity .3s ease'
    li.style.opacity = '0'
    return new Promise((pronto) =>
      window.setTimeout(() => void fecharAltura(li, h).then(pronto), 300),
    )
  }

  // Cada grão vai para um dos pedaços, mais cedo à esquerda e com um pouco de sorte.
  const cols = Math.ceil(w / GRAO)
  const lins = Math.ceil(h / GRAO)
  const telas = Array.from({ length: PEDACOS }, () => {
    const c = document.createElement('canvas')
    c.width = cols
    c.height = lins
    return c
  })
  const dados = telas.map((c) => c.getContext('2d')!.createImageData(cols, lins))
  for (let y = 0; y < lins; y++) {
    for (let x = 0; x < cols; x++) {
      const k = Math.min(
        PEDACOS - 1,
        Math.max(
          0,
          Math.floor(
            PEDACOS * ((x / cols) * 0.55 + Math.random() * 0.45 + (Math.random() - 0.5) * 0.15),
          ),
        ),
      )
      dados[k].data[(y * cols + x) * 4 + 3] = 255
    }
  }

  const camada = document.createElement('div')
  camada.setAttribute('aria-hidden', 'true')
  camada.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${w}px;height:${h}px;pointer-events:none;z-index:60;overflow:visible`
  const fundo = getComputedStyle(li.querySelector('.arrastavel') ?? li).backgroundColor

  telas.forEach((tela, i) => {
    tela.getContext('2d')!.putImageData(dados[i], 0, 0)
    const mascara = `url(${tela.toDataURL()})`
    const copia = li.cloneNode(true) as HTMLElement
    copia.style.cssText += `;position:absolute;left:0;top:0;width:${w}px;height:${h}px;margin:0;border:0;background:${fundo};-webkit-mask-image:${mascara};mask-image:${mascara};-webkit-mask-size:100% 100%;mask-size:100% 100%;opacity:1;translate:none;transition:none`
    camada.appendChild(copia)
    const angulo = (Math.random() - 0.3) * Math.PI * 0.5
    const distancia = 60 + Math.random() * 120
    copia.animate(
      [
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1, filter: 'grayscale(0) blur(0)' },
        { offset: 0.35, opacity: 0.9, filter: 'grayscale(.7) blur(.4px)' },
        {
          transform: `translate(${(Math.cos(angulo) * distancia).toFixed(1)}px,${(-Math.abs(Math.sin(angulo)) * distancia - 30).toFixed(1)}px) rotate(${((Math.random() - 0.5) * 18).toFixed(1)}deg)`,
          opacity: 0,
          filter: 'grayscale(1) blur(2px)',
        },
      ],
      {
        duration: 900 + Math.random() * 500,
        delay: i * 32,
        easing: 'cubic-bezier(.45,.05,.55,.95)',
        fill: 'forwards',
      },
    )
  })

  document.body.appendChild(camada)
  li.style.visibility = 'hidden'
  window.setTimeout(() => camada.remove(), 2400)
  return new Promise((pronto) =>
    window.setTimeout(() => void fecharAltura(li, h).then(pronto), 900),
  )
}
