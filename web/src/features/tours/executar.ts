import { driver, type Driver, type DriveStep, type PopoverDOM } from 'driver.js'
import 'driver.js/dist/driver.css'
import '@/styles/tour.css'
import { reduzMovimento } from '@/lib/movimento'
import { acharAlvo, esperar, esperarAlvo, estaVisivel } from './dom'
import type { Tour } from './tipos'

/** Como o tour terminou: `concluido` e `pulado` contam como visto; os outros não. */
export type ResultadoDoTour = 'concluido' | 'pulado' | 'sem-passos' | 'interrompido'

/** Cada passo: vai aparecer (`ok`), não vai (`pular`) ou só se saberá depois do preparo. */
type Situacao = 'ok' | 'pular' | 'incerto'

const CLASSE = 'rpg-tour'
/** A partir daqui é o layout do PC; abaixo, o balão desce para a base da tela. */
const LARGURA_DO_PC = 1024

/** Os botões do balão que o Tab alcança: o foco fica preso nele. */
function botoesDoBalao() {
  return [...document.querySelectorAll<HTMLButtonElement>(`.${CLASSE} button`)].filter(
    (b) =>
      !b.disabled &&
      !b.classList.contains('driver-popover-btn-disabled') &&
      getComputedStyle(b).visibility !== 'hidden',
  )
}

function prenderOFoco(e: KeyboardEvent) {
  if (e.key !== 'Tab') return
  const botoes = botoesDoBalao()
  if (botoes.length === 0) return
  e.preventDefault()
  e.stopImmediatePropagation()
  const i = botoes.indexOf(document.activeElement as HTMLButtonElement)
  const proximo = e.shiftKey ? (i <= 0 ? botoes.length - 1 : i - 1) : (i + 1) % botoes.length
  botoes[proximo].focus({ preventScroll: true })
}

/**
 * Roda o tour com o driver.js (que só é baixado quando um tour abre). Resolve quando ele
 * termina; o `sinal` fecha o tour sem marcar como visto (a pessoa saiu da tela).
 *
 * É o "Async Tour" do driver.js: `onNextClick` e `onPrevClick` preparam o próximo passo (o
 * `preparar()` dele) e só então chamam `moveTo`. Passo cujo elemento não aparece é pulado, e o
 * contador ("2 de 5") só conta os que vão aparecer.
 */
export async function executarTour(inteiro: Tour, sinal: AbortSignal): Promise<ResultadoDoTour> {
  const noCelular = () => window.innerWidth < LARGURA_DO_PC
  const tour = noCelular() ? { ...inteiro, steps: inteiro.steps.filter((p) => !p.soNoPc) } : inteiro

  // O elemento pode estar chegando (dados, grade da ficha): espera algum passo aparecer.
  const limite = performance.now() + 2500
  while (!tour.steps.some((p) => estaVisivel(acharAlvo(p.alvo)))) {
    if (sinal.aborted) return 'interrompido'
    if (performance.now() >= limite) {
      // Nada à vista, mas um passo ainda pode trazer o seu elemento (só passos novos, no celular).
      if (tour.steps.some((p) => p.preparar)) break
      return 'sem-passos'
    }
    await esperar(80)
  }
  if (sinal.aborted) return 'interrompido'

  const situacao: Situacao[] = tour.steps.map((p) =>
    estaVisivel(acharAlvo(p.alvo)) ? 'ok' : p.preparar ? 'incerto' : 'pular',
  )
  const calmo = reduzMovimento()

  const aparecem = () => situacao.filter((s) => s !== 'pular').length
  const vizinho = (de: number, sentido: 1 | -1) => {
    for (let j = de + sentido; j >= 0 && j < situacao.length; j += sentido) {
      if (situacao[j] !== 'pular') return j
    }
    return -1
  }

  /** Prepara o passo e confere se o elemento aparece; senão, ele é pulado. */
  const preparado = async (j: number) => {
    const passo = tour.steps[j]
    try {
      await passo.preparar?.()
    } catch {
      // um preparo que falha só faz o passo ser pulado
    }
    const el = await esperarAlvo(passo.alvo, passo.preparar ? 1500 : 0)
    situacao[j] = el ? 'ok' : 'pular'
    return el !== null
  }

  /** O contador, o "Pular tour" no topo do balão, o Concluir e o Voltar escondido no primeiro. */
  const ajustar = (popover: PopoverDOM | undefined, i: number | undefined) => {
    if (!popover || i === undefined) return
    const posicao = situacao.slice(0, i + 1).filter((s) => s !== 'pular').length
    popover.progress.textContent = `${posicao} de ${aparecem()}`
    popover.nextButton.textContent = vizinho(i, 1) === -1 ? 'Concluir' : 'Próximo'
    popover.previousButton.style.visibility = vizinho(i, -1) === -1 ? 'hidden' : 'visible'
    popover.closeButton.textContent = 'Pular tour'
    popover.closeButton.setAttribute('aria-label', 'Pular tour')
    let topo = popover.wrapper.querySelector('.rpg-tour-topo')
    if (!topo) {
      topo = document.createElement('div')
      topo.className = 'rpg-tour-topo'
      popover.wrapper.prepend(topo)
    }
    topo.append(popover.progress, popover.closeButton)
  }

  const textoDo = (passo: Tour['steps'][number]) =>
    noCelular() && passo.textoNoCelular ? passo.textoNoCelular : passo.texto

  /**
   * No celular, o balão fica na base da tela, na largura toda; no topo quando o elemento está na
   * metade de baixo (a barra fixa no rodapé), para não cobri-lo.
   */
  const posicionar = (popover: PopoverDOM, elemento: Element | undefined) => {
    if (!noCelular()) return
    const embaixo = (elemento?.getBoundingClientRect().top ?? 0) > window.innerHeight / 2
    Object.assign(popover.wrapper.style, {
      left: '12px',
      right: '12px',
      top: embaixo ? 'calc(12px + env(safe-area-inset-top))' : 'auto',
      bottom: embaixo ? 'auto' : 'calc(12px + env(safe-area-inset-bottom))',
      width: 'auto',
      maxWidth: 'none',
      transform: 'none',
    })
  }

  return new Promise<ResultadoDoTour>((resolver) => {
    let final: ResultadoDoTour | null = null
    let ativo = false
    let ocupado = false

    const passos: DriveStep[] = tour.steps.map((p) => ({
      // O alvo pode ter um elemento para o PC e outro para o celular: vale o que aparece.
      element: () => acharAlvo(p.alvo) ?? document.body,
      scrollIntoView: { block: p.alto ? 'start' : 'center' },
      popover: { title: p.titulo, description: textoDo(p), align: 'center' },
    }))

    const aoAbortar = () => terminar('interrompido')
    const limpar = () => {
      window.removeEventListener('keydown', prenderOFoco, true)
      sinal.removeEventListener('abort', aoAbortar)
    }

    const d: Driver = driver({
      steps: passos,
      popoverClass: CLASSE,
      animate: !calmo,
      smoothScroll: !calmo,
      allowScroll: true,
      overlayColor: '#121212',
      overlayOpacity: 0.58,
      overlayClickBehavior: 'none',
      stagePadding: 6,
      stageRadius: 14,
      popoverOffset: 12,
      disableActiveInteraction: true,
      showProgress: true,
      progressText: '{{current}} de {{total}}',
      nextBtnText: 'Próximo',
      prevBtnText: 'Voltar',
      doneBtnText: 'Concluir',
      closeBtnLabel: 'Pular tour',
      showButtons: ['next', 'previous', 'close'],
      onNextClick: () => void andar(1),
      onPrevClick: () => void andar(-1),
      onPopoverRender: (popover, { index }) => ajustar(popover, index),
      onPopoverPositioned: (popover, { state }) => posicionar(popover, state.activeElement),
      onDestroyed: (_el, _passo, { reason }) => {
        limpar()
        ativo = false
        resolver(final ?? (reason === 'done' ? 'concluido' : 'pulado'))
      },
    })

    function terminar(resultado: ResultadoDoTour) {
      final ??= resultado
      if (ativo) d.destroy()
      else {
        limpar()
        resolver(final)
      }
    }

    function mostrar(j: number) {
      if (ativo) d.moveTo(j)
      else {
        ativo = true
        d.drive(j)
      }
    }

    /** Vai ao próximo passo que vai aparecer, no sentido dado; sem nenhum, termina (ou fica). */
    async function andar(sentido: 1 | -1) {
      if (ocupado) return
      ocupado = true
      try {
        const atual = d.getActiveIndex() ?? -1
        let j = atual
        for (;;) {
          j = vizinho(j, sentido)
          if (j === -1) break
          if (tour.steps[j].preparar) {
            d.updatePopover({ description: 'Carregando…' })
            ajustar(d.getState('popover'), d.getActiveIndex())
          }
          const achou = await preparado(j)
          if (sinal.aborted) return
          if (achou) {
            mostrar(j)
            return
          }
        }
        if (sentido === 1) terminar('concluido')
        else if (tour.steps[atual]) {
          // Nenhum passo anterior apareceu: fica onde estava, com o texto de volta.
          const passo = tour.steps[atual]
          d.updatePopover({ title: passo.titulo, description: textoDo(passo) })
          ajustar(d.getState('popover'), d.getActiveIndex())
        }
      } finally {
        ocupado = false
      }
    }

    sinal.addEventListener('abort', aoAbortar)
    window.addEventListener('keydown', prenderOFoco, true)

    // O primeiro passo que vai aparecer (um que precise de preparo roda antes de abrir).
    ocupado = true
    void (async () => {
      let j = situacao.findIndex((s) => s !== 'pular')
      while (j !== -1 && !sinal.aborted) {
        if (await preparado(j)) {
          ocupado = false
          mostrar(j)
          return
        }
        j = vizinho(j, 1)
      }
      ocupado = false
      terminar(sinal.aborted ? 'interrompido' : 'sem-passos')
    })()
  })
}
