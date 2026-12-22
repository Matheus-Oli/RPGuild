import MindElixir, { type NodeObj, type Topic } from 'mind-elixir'
import {
  mudarMapaMental,
  NOTA_MAXIMA,
  RAIZ,
  type MapaMental,
  type MudancaDoMapaMental,
  type NoDoMapaMental,
} from '@/lib/api/mapasMentais'
import { isApiError } from '@/lib/api/problem'
import {
  aparencia,
  aplicar,
  aplicarDaApi,
  conteudoDe,
  diferenca,
  doMindElixir,
  paraApi,
  paraMindElixir,
  vazia,
  type Conteudo,
  type Diferenca,
  type ExtrasDoItem,
} from './conteudo'
import { linkServe } from './extras'
import { TEMA } from './tema'

export interface EstadoDoEditor {
  /** `salvo`, `salvando`, ou `sem-conexao` (tentando de novo). */
  gravacao: 'salvo' | 'salvando' | 'sem-conexao'
  podeDesfazer: boolean
  podeRefazer: boolean
  /** Os itens selecionados (sem a raiz em `soRaiz`), para a barra. */
  selecionados: string[]
  soRaiz: boolean
  cor: string | null
  ligacaoSelecionada: boolean
  /** Esperando o clique no segundo item da ligação. */
  ligando: boolean
  /** Só tem a raiz. */
  vazio: boolean
  /** Em %. */
  zoom: number
  /** O conteúdo como está na tela, com o que ainda não foi gravado. */
  conteudo: Conteudo
}

/** Os selos do item que abrem alguma coisa. */
export type Selo = 'nota' | 'link' | 'comentarios'
const SELOS: Selo[] = ['nota', 'link', 'comentarios']
/** Quanto o dedo pode errar o selo (px). */
const FOLGA_DO_SELO = 6

export type Lado = 'esquerda' | 'direita'

export const ESTADO_INICIAL: EstadoDoEditor = {
  gravacao: 'salvo',
  podeDesfazer: false,
  podeRefazer: false,
  selecionados: [],
  soRaiz: false,
  cor: null,
  ligacaoSelecionada: false,
  ligando: false,
  vazio: false,
  zoom: 100,
  conteudo: { nos: new Map(), ligacoes: new Map() },
}

const TEXTOS_DO_MENU = {
  addChild: 'Adicionar dentro',
  addParent: 'Adicionar um nível acima',
  addSibling: 'Adicionar ao lado',
  removeNode: 'Apagar',
  focus: '',
  cancelFocus: '',
  moveUp: 'Mover para cima',
  moveDown: 'Mover para baixo',
  link: 'Ligar a outro item',
  linkBidirectional: 'Ligar nos dois sentidos',
  clickTips: 'Clique no outro item',
  summary: '',
}

/** As teclas que o mapa usa; as outras seguem para o navegador (F5, Ctrl+T...). */
const TECLAS = new Set([
  'Enter',
  'Tab',
  'F1',
  'F2',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'Delete',
  'Backspace',
])
const TECLAS_COM_CTRL = new Set(['Enter', '=', '-', '0', 'c', 'x', 'v'])

/** Com menos que isto livre à esquerda, o painel está embaixo, e não do lado (px). */
const FOLGA_DO_LADO = 100
const PASSOS_NO_HISTORICO = 100
const ESPERA_DO_CLIQUE_DUPLO_MS = 300
const ESPERA_MAXIMA_MS = 15_000
/** No celular, um mapa grande abre legível, no meio, em vez de inteiro e minúsculo. */
const MENOR_ZOOM_AO_ABRIR = 0.7

const texto = (v: unknown) => (typeof v === 'string' && v ? v : null)

/** O item colado pode vir de fora: só o que o site conhece entra (nada de HTML pronto). */
function limparColado(obj: NodeObj) {
  const permitidos = new Set(['id', 'topic', 'metadata', 'children', 'expanded', 'parent'])
  for (const chave of Object.keys(obj)) {
    if (!permitidos.has(chave)) delete (obj as unknown as Record<string, unknown>)[chave]
  }
  obj.topic = String(obj.topic ?? '')
  const extras = (obj.metadata ?? {}) as Partial<Record<keyof ExtrasDoItem, unknown>>
  const link = texto(extras.link)
  const imagem = extras.imagem as Partial<ExtrasDoItem['imagem']>
  const limpos: ExtrasDoItem = {
    cor: texto(extras.cor),
    nota: texto(extras.nota)?.slice(0, NOTA_MAXIMA) ?? null,
    link: link && linkServe(link) ? link : null,
    imagem:
      imagem &&
      /^https?:.*\/mindmaps\//.test(String(imagem.url)) &&
      Number(imagem.width) > 0 &&
      Number(imagem.height) > 0
        ? { url: imagem.url!, width: Number(imagem.width), height: Number(imagem.height) }
        : null,
  }
  obj.metadata = limpos
  Object.assign(obj, aparencia(limpos))
  obj.children?.forEach(limparColado)
}

/**
 * Liga o Mind Elixir ao mapa compartilhado. Cada mudança local vai para a API na hora, uma de cada
 * vez; as dos outros chegam pelo hub e entram por baixo das locais que ainda não foram gravadas, sem
 * fechar o texto que a pessoa está escrevendo. O desfazer é só do que ela mesma fez.
 */
export class EditorDoMapa {
  readonly mind: MindElixir
  private readonly mapa: MapaMental
  private readonly aoMudar: (estado: EstadoDoEditor) => void
  private readonly aoRecusar: (erro: unknown) => void
  private readonly recarregar: () => void
  private readonly aoAbrirSelo: (id: string, selo: Selo) => void

  /** O último conteúdo confirmado pela API, e a versão dele. */
  private servidor: Conteudo
  private versao: number
  /** A mudança que está indo para a API agora. */
  private voo: Diferenca | null = null
  /** O que a pessoa vê (ou vai ver, quando soltar o mouse ou fechar o texto). */
  private local: Conteudo
  private naTela: Conteudo
  private desenhos = 0
  private pendentes: (() => void)[] = []
  private desfeitos: { ida: Diferenca; volta: Diferenca }[] = []
  private feitos: { ida: Diferenca; volta: Diferenca }[] = []
  /** Quantos comentários cada item tem. */
  private comentarios: ReadonlyMap<string, number> = new Map()
  private estado = ESTADO_INICIAL
  private falhas = 0
  private novaTentativa = 0
  private apertado = false
  private soltouEm = 0
  private pronto = false
  private destruido = false
  private ligandoDe: string | null = null
  private raiz: ReturnType<EditorDoMapa['medirRaiz']> | null = null
  private readonly desligar = new AbortController()

  constructor(
    el: HTMLElement,
    mapa: MapaMental,
    podeEditar: boolean,
    ouvintes: {
      aoMudar: (estado: EstadoDoEditor) => void
      aoRecusar: (erro: unknown) => void
      recarregar: () => void
      aoAbrirSelo: (id: string, selo: Selo) => void
    },
  ) {
    this.mapa = mapa
    this.aoMudar = ouvintes.aoMudar
    this.aoRecusar = ouvintes.aoRecusar
    this.recarregar = ouvintes.recarregar
    this.aoAbrirSelo = ouvintes.aoAbrirSelo
    this.servidor = this.local = this.naTela = conteudoDe(mapa)
    this.versao = mapa.version

    this.mind = new MindElixir({
      el,
      direction: MindElixir.SIDE,
      editable: podeEditar,
      toolBar: false,
      allowUndo: false,
      // O arrasto com o botão esquerdo move o mapa; com o direito, seleciona vários.
      mouseSelectionButton: 2,
      newTopicName: 'Novo item',
      contextMenu: { focus: false, link: true, locale: TEXTOS_DO_MENU },
      scaleMin: 0.2,
      scaleMax: 2,
      before: {
        copyNodes: (itens) => {
          itens.forEach((t) => limparColado(t.nodeObj))
          return true
        },
      },
      theme: TEMA,
    })
    void this.iniciar(el)
  }

  private async iniciar(el: HTMLElement) {
    const erro = await this.mind.init(paraMindElixir(this.local))
    if (erro || this.destruido) return
    this.pronto = true
    const { bus } = this.mind
    bus.addListener('operation', (op) => {
      if (op.name === 'beginEdit') this.escreverNoItem(op.target.id)
      else this.lerDaTela()
    })
    bus.addListener('selectNodes', () => {
      this.fecharLigacao()
      this.avisarSelecao()
    })
    // O zoom muda o ponto de origem do quadro.
    bus.addListener('scale', () => {
      this.raiz = this.medirRaiz()
      this.avisar()
    })
    bus.addListener('unselectNodes', () => this.avisarSelecao())
    bus.addListener('selectArrow', () => this.avisarSelecao())
    bus.addListener('unselectArrow', () => this.avisarSelecao())

    // Vale para o botão da barra e para o menu do botão direito.
    const criarSeta = this.mind.createArrow
    this.mind.createArrow = (de, para, opcoes) =>
      criarSeta.call(this.mind, de, para, { ...this.arco(de, para), ...opcoes })

    const { signal } = this.desligar
    el.addEventListener('pointerdown', () => (this.apertado = true), { signal, capture: true })
    const soltar = () => {
      this.apertado = false
      this.soltouEm = Date.now()
      window.setTimeout(() => this.rodarPendentes(), ESPERA_DO_CLIQUE_DUPLO_MS + 10)
    }
    window.addEventListener('pointerup', soltar, { signal })
    window.addEventListener('pointercancel', soltar, { signal })
    // `blur`, e não `focusout`: a caixa de texto sai da página no meio do `blur`, e o `focusout`
    // dela não chega aqui.
    el.addEventListener('blur', () => window.setTimeout(() => this.rodarPendentes()), {
      signal,
      capture: true,
    })
    // O Mind Elixir ouve no próprio `el`: a captura decide antes o que chega nele.
    el.parentElement!.addEventListener('keydown', (e) => this.filtrarTecla(e), {
      signal,
      capture: true,
    })
    el.addEventListener('click', (e) => this.clicar(e), { signal })
    this.rodarPendentes()
    this.ajustar(MENOR_ZOOM_AO_ABRIR)
    this.avisar()
  }

  destruir() {
    this.destruido = true
    this.desligar.abort()
    this.mind.destroy()
  }

  /** Os selos não recebem o toque (o item todo se arrasta): acha pelo lugar do clique. */
  private clicar(e: MouseEvent) {
    const item = (e.target as Element).closest<Topic>('.me-tpc')
    if (!item || this.ligandoDe || e.detail > 1) return
    for (const el of item.querySelectorAll('.mm-selo')) {
      const c = el.getBoundingClientRect()
      const acertou =
        e.clientX >= c.left - FOLGA_DO_SELO &&
        e.clientX <= c.right + FOLGA_DO_SELO &&
        e.clientY >= c.top - FOLGA_DO_SELO &&
        e.clientY <= c.bottom + FOLGA_DO_SELO
      const selo = SELOS.find((s) => el.classList.contains(s))
      if (acertou && selo) return this.aoAbrirSelo(item.nodeObj.id, selo)
    }
  }

  /** Há mudança que a API ainda não confirmou. */
  get faltaGravar() {
    return this.voo !== null || !vazia(diferenca(this.servidor, this.local))
  }

  permitirEditar(pode: boolean) {
    if (this.mind.editable === pode || this.destruido) return
    if (pode) this.mind.enableEdit()
    else {
      this.ligandoDe = null
      this.mind.clearSelection()
      this.mind.disableEdit()
    }
    this.avisarSelecao()
  }

  // ---- O que vem da API ----

  receber(mudanca: MudancaDoMapaMental) {
    this.quandoDer(() => {
      if (mudanca.version <= this.versao) return
      // Um aviso se perdeu ou veio fora de ordem.
      if (mudanca.version > this.versao + 1) return this.recarregar()
      this.trocarServidor(aplicarDaApi(this.servidor, mudanca), mudanca.version)
    })
  }

  receberInteiro(mapa: MapaMental) {
    this.quandoDer(() => {
      if (mapa.version > this.versao) this.trocarServidor(conteudoDe(mapa), mapa.version)
    })
  }

  /** Põe a mudança dos outros por baixo do que ainda é só local. */
  private trocarServidor(novo: Conteudo, versao: number, pousou = false) {
    const soLocal = diferenca(this.base(), this.local)
    this.servidor = novo
    this.versao = Math.max(versao, this.versao)
    if (pousou) this.voo = null
    this.local = aplicar(this.base(), soLocal)
    this.desenhar()
  }

  /** O que a API tem, contando com a mudança que está a caminho. */
  private base() {
    return this.voo ? aplicar(this.servidor, this.voo) : this.servidor
  }

  private ocupado() {
    return (
      !this.pronto ||
      this.apertado ||
      // Redesenhar entre os dois cliques troca o item de baixo do ponteiro, e o texto não abre.
      Date.now() - this.soltouEm < ESPERA_DO_CLIQUE_DUPLO_MS ||
      !!this.mind.container?.querySelector('#input-box')
    )
  }

  private quandoDer(fazer: () => void) {
    if (this.ocupado() || this.pendentes.length) this.pendentes.push(fazer)
    else fazer()
  }

  private rodarPendentes() {
    while (!this.destruido && this.pendentes.length && !this.ocupado()) this.pendentes.shift()!()
  }

  // ---- O que a pessoa faz ----

  /**
   * A biblioteca escreve numa caixa solta por cima do item, que fica com o tamanho antigo por baixo.
   * Aqui a caixa entra no lugar do texto, e o próprio item cresce e encolhe com o que se escreve.
   */
  private escreverNoItem(id: string) {
    const item = this.achar(id)
    // O aviso vem com a caixa já no quadro e antes do foco: mudar de lugar depois a fecharia.
    const caixa = this.mind.nodes.lastElementChild
    if (!item || !(caixa instanceof HTMLElement)) return
    caixa.style.cssText = ''
    item.insertBefore(caixa, item.text)
    const acompanhar = () => {
      if (this.destruido) return
      this.mind.linkDiv()
      this.segurarRaiz()
    }
    caixa.addEventListener('input', acompanhar)
    // Sem mudar nada, a biblioteca não refaz as linhas ao fechar.
    caixa.addEventListener('blur', () => requestAnimationFrame(acompanhar))
  }

  private lerDaTela() {
    this.segurarRaiz()
    if (this.mind.currentNode) this.mind.scrollIntoView(this.mind.currentNode)
    const { nodeData, arrows } = this.mind
    const lido = doMindElixir(nodeData, arrows, this.local)
    for (const l of lido.ligacoes.values()) {
      // O nome que a biblioteca dá para uma ligação nova.
      if (l.label === 'Custom Link') l.label = 'Ligação'
    }
    this.naTela = lido
    this.registrar(lido)
  }

  private registrar(novo: Conteudo) {
    const ida = diferenca(this.local, novo)
    if (vazia(ida)) return
    this.feitos.push({ ida, volta: diferenca(novo, this.local) })
    if (this.feitos.length > PASSOS_NO_HISTORICO) this.feitos.shift()
    this.desfeitos = []
    this.local = novo
    // O nome da ligação e o texto cortado no limite ainda não estão na tela. Fora do evento: a
    // biblioteca ainda termina a operação depois de avisar.
    window.setTimeout(() => this.quandoDer(() => this.desenhar(true)))
    this.enviar()
  }

  private aplicarNoLocal(d: Diferenca) {
    this.local = aplicar(this.local, d)
    this.desenhar()
    this.enviar()
  }

  desfazer() {
    const passo = this.feitos.pop()
    if (!passo) return
    this.desfeitos.push(passo)
    this.aplicarNoLocal(passo.volta)
  }

  refazer() {
    const passo = this.desfeitos.pop()
    if (!passo) return
    this.feitos.push(passo)
    this.aplicarNoLocal(passo.ida)
  }

  pintar(cor: string | null) {
    const nos = new Map(this.local.nos)
    for (const id of this.estado.selecionados) {
      const no = nos.get(id)
      if (no) nos.set(id, { ...no, color: cor })
    }
    this.registrar({ ...this.local, nos })
    this.desenhar()
  }

  link(id: string) {
    return this.local.nos.get(id)?.link ?? null
  }

  mudarItem(id: string, mudou: Partial<Pick<NoDoMapaMental, 'note' | 'link' | 'image'>>) {
    const no = this.local.nos.get(id)
    if (no)
      this.registrar({ ...this.local, nos: new Map(this.local.nos).set(id, { ...no, ...mudou }) })
  }

  contarComentarios(comentarios: ReadonlyMap<string, number>) {
    this.comentarios = comentarios
    this.quandoDer(() => this.desenhar(true, true))
  }

  /** Tira o item de baixo do painel que abriu por cima do mapa. */
  mostrarItem(id: string, painel: DOMRect) {
    if (!this.pronto) return
    const { map } = this.mind
    // Mede onde o mapa vai parar, e não o meio de uma animação.
    map.style.transition = 'none'
    const item = this.achar(id)?.getBoundingClientRect()
    if (!item) return
    const cobre =
      item.right > painel.left &&
      item.left < painel.right &&
      item.bottom > painel.top &&
      item.top < painel.bottom
    if (!cobre) return
    // O painel fica do lado (PC) ou embaixo (celular): o item vai para o meio do que sobrou.
    const doLado = painel.left > FOLGA_DO_LADO
    const x = doLado ? painel.left / 2 : window.innerWidth / 2
    const y = doLado ? (item.top + item.bottom) / 2 : painel.top / 2
    map.style.transition = 'transform 0.3s'
    window.setTimeout(() => (map.style.transition = 'none'), 300)
    this.empurrar(x - (item.left + item.right) / 2, y - (item.top + item.bottom) / 2)
  }

  /** Sem `lado`, um item da raiz vai para o lado com menos ramos. */
  adicionarDentro = (lado?: Lado) => {
    const { mind } = this
    if (!lado) return void mind.addChild()
    // A biblioteca só escolhe o lado sozinha: durante a chamada, o mapa inteiro é daquele lado.
    const direction = lado === 'esquerda' ? MindElixir.LEFT : MindElixir.RIGHT
    const gerar = mind.generateNewObj
    const antes = mind.direction
    mind.generateNewObj = () => ({ ...gerar.call(mind), direction })
    mind.direction = direction
    try {
      mind.addChild()
    } finally {
      mind.generateNewObj = gerar
      mind.direction = antes
    }
  }
  adicionarAoLado = () => void this.mind.insertSibling('after')

  escrever = () => {
    const { mind } = this
    if (mind.currentArrow) mind.editArrowLabel(mind.currentArrow)
    else void mind.beginEdit()
  }

  apagar = () => {
    const { mind } = this
    if (mind.currentArrow) mind.removeArrow()
    else void mind.removeNodes(mind.currentNodes.filter((t) => t.nodeObj.id !== RAIZ))
  }

  /** Começa (ou cancela) uma ligação: o próximo item clicado é a outra ponta. */
  ligar = () => {
    this.ligandoDe = this.ligandoDe ? null : (this.mind.currentNode?.nodeObj.id ?? null)
    this.avisarSelecao()
  }

  private fecharLigacao() {
    const para = this.mind.currentNode
    if (!this.ligandoDe || !para || para.nodeObj.id === this.ligandoDe) return
    const de = this.achar(this.ligandoDe)
    this.ligandoDe = null
    // Depois do clique terminar: criar a seta no meio dele perde a seleção.
    if (de) window.setTimeout(() => !this.destruido && this.mind.createArrow(de, para))
  }

  /** Entre itens lado a lado a linha sairia reta, por cima dos textos do meio: faz um arco. */
  private arco(de: Topic, para: Topic) {
    const [a, b] = [de.getBoundingClientRect(), para.getBoundingClientRect()]
    const dx = Math.abs(a.x + a.width / 2 - b.x - b.width / 2) / this.mind.scaleVal
    const dy = Math.abs(a.y + a.height / 2 - b.y - b.height / 2) / this.mind.scaleVal
    if (dx < dy * 1.5) return {}
    const altura = Math.round(Math.max(70, Math.min(180, dx * 0.25)))
    return { delta1: { x: 0, y: -altura }, delta2: { x: 0, y: -altura } }
  }

  aproximar = (passo: number) => this.mind.scale(this.mind.scaleVal + passo)
  tamanhoReal = () => this.mind.scale(1)

  /**
   * Onde a seleção está na tela e de que lados ela cresce, para as ferramentas. `null` quando elas
   * atrapalhariam: escrevendo, arrastando um item, escolhendo a outra ponta de uma ligação.
   */
  caixaDaSelecao() {
    const { mind } = this
    if (this.destruido || !this.pronto || this.ligandoDe) return null
    if (mind.dragged?.length || mind.container.querySelector('#input-box')) return null
    const itens: Element[] = mind.currentNodes.length
      ? mind.currentNodes
      : mind.currentArrow?.labelEl
        ? [mind.currentArrow.labelEl]
        : []
    const caixas = itens.filter((t) => t.isConnected).map((t) => t.getBoundingClientRect())
    if (!caixas.length) return null
    const esquerda = Math.min(...caixas.map((c) => c.left))
    const direita = Math.max(...caixas.map((c) => c.right))
    const cima = Math.min(...caixas.map((c) => c.top))
    const baixo = Math.max(...caixas.map((c) => c.bottom))
    if (direita < 0 || baixo < 0 || esquerda > innerWidth || cima > innerHeight) return null
    const [item] = mind.currentNodes
    const lados: Lado[] = !item
      ? []
      : item.nodeObj.id === RAIZ
        ? ['esquerda', 'direita']
        : [item.closest('.me-main.lhs') ? 'esquerda' : 'direita']
    const temFilhos = !!item?.nodeObj.children?.length && item.nodeObj.id !== RAIZ
    return { esquerda, direita, cima, baixo, lados, temFilhos }
  }

  /** O mapa inteiro na tela, com a raiz no meio. `minimo`: não diminui além disso, mesmo se não couber. */
  ajustar = (minimo = 0) => {
    this.mind.scaleFit()
    if (this.mind.scaleVal < minimo) this.mind.scale(minimo)
    this.mind.toCenter()
    this.raiz = this.medirRaiz()
  }

  /** Muda quando a seleção, o zoom ou o desenho do mapa mudam (não ao arrastar o mapa). */
  get oQueEstaNaTela() {
    return `${this.desenhos}|${this.mind.scaleVal}|${this.estado.selecionados.join()}`
  }

  /** Quantos itens ficariam debaixo deste retângulo da tela. */
  itensCobertos(r: { x: number; y: number; largura: number; altura: number }) {
    return [...this.mind.nodes.querySelectorAll('.me-tpc')].filter((t) => {
      const c = t.getBoundingClientRect()
      return c.left < r.x + r.largura && c.right > r.x && c.top < r.y + r.altura && c.bottom > r.y
    }).length
  }

  private filtrarTecla(e: KeyboardEvent) {
    // Escrevendo num item: a caixa de texto cuida das teclas dela.
    if ((e.target as HTMLElement).id === 'input-box') return
    const ctrl = e.ctrlKey || e.metaKey
    const tecla = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (this.mind.editable && ctrl && (tecla === 'z' || tecla === 'y')) {
      e.preventDefault()
      e.stopPropagation()
      if (tecla === 'y' || e.shiftKey) this.refazer()
      else this.desfazer()
      return
    }
    const passa = ctrl ? TECLAS_COM_CTRL.has(tecla) : TECLAS.has(tecla)
    // Sem poder editar, o Tab e as setas voltam a ser da página.
    if (!passa || !this.mind.editable) e.stopPropagation()
  }

  // ---- Gravar ----

  private enviar() {
    if (this.voo || this.novaTentativa) return this.avisar()
    const mudou = diferenca(this.servidor, this.local)
    if (vazia(mudou)) return this.avisar()
    this.voo = mudou
    this.avisar()
    mudarMapaMental(this.mapa.campaignId, this.mapa.id, paraApi(mudou, this.local)).then(
      (resposta) => {
        this.falhas = 0
        this.quandoDerMesmoFechado(() => this.pousar(resposta))
      },
      (erro: unknown) => this.falhou(erro),
    )
  }

  private pousar(resposta: MudancaDoMapaMental) {
    const pulou = resposta.version > this.versao + 1
    // O aviso do hub com esta mesma mudança pode ter chegado antes da resposta.
    const servidor =
      resposta.version > this.versao ? aplicarDaApi(this.servidor, resposta) : this.servidor
    // Com avisos no meio faltando, a versão fica como está: o mapa inteiro, que vem a seguir, vale.
    this.trocarServidor(servidor, pulou ? this.versao : resposta.version, true)
    if (pulou) this.recarregar()
    this.enviar()
  }

  private falhou(erro: unknown) {
    this.voo = null
    const recusou = isApiError(erro) && erro.status >= 400 && erro.status < 500
    // 401: a sessão está sendo renovada; 429: espera a vez.
    if (recusou && erro.status !== 401 && erro.status !== 429) {
      this.feitos = []
      this.desfeitos = []
      this.quandoDerMesmoFechado(() => {
        this.local = this.servidor
        this.desenhar()
        this.avisar()
      })
      this.aoRecusar(erro)
      return
    }
    const espera = Math.min(1000 * 2 ** this.falhas++, ESPERA_MAXIMA_MS)
    this.novaTentativa = window.setTimeout(() => {
      this.novaTentativa = 0
      this.enviar()
    }, espera)
    this.avisar()
  }

  /** Quem saiu da tela com algo a gravar continua gravando, sem desenhar. */
  private quandoDerMesmoFechado(fazer: () => void) {
    if (this.destruido) fazer()
    else this.quandoDer(fazer)
  }

  // ---- A tela ----

  private desenhar(sempreConferir = false, forcar = false) {
    if (this.destruido) return
    if (!sempreConferir && this.local === this.naTela) return
    if (!forcar && vazia(diferenca(this.naTela, this.local)) && !this.textoDiferenteNaTela()) return
    const { mind } = this
    const selecionados = mind.currentNodes.map((t) => t.nodeObj.id)
    const seta = mind.currentArrow?.arrowObj.id
    mind.diffRefresh(paraMindElixir(this.local, this.recolhidos(), this.comentarios))
    this.segurarRaiz()
    this.naTela = this.local
    const itens = selecionados.map((id) => this.achar(id)).filter((t) => t !== null)
    if (itens.length) mind.selectNodes(itens)
    const grupo = seta && mind.nodes.querySelector(`#a-${CSS.escape(seta)}`)
    if (grupo) mind.selectArrow(grupo as never)
    if (this.ligandoDe && !this.local.nos.has(this.ligandoDe)) this.ligandoDe = null
    this.avisarSelecao()
  }

  /** O que foi lido da tela pode ter sido ajustado (limite de tamanho, nome da ligação). */
  private textoDiferenteNaTela() {
    const { arrows, nodeData } = this.mind
    if (arrows.some((a) => this.local.ligacoes.get(a.id)?.label !== a.label)) return true
    const difere = (n: NodeObj): boolean =>
      this.local.nos.get(n.id)?.text !== n.topic || !!n.children?.some(difere)
    return difere(nodeData)
  }

  /** Onde a raiz fica dentro do quadro, sem contar o arrasto e o zoom. */
  private medirRaiz() {
    const { map } = this.mind
    const raiz = map.querySelector<HTMLElement>('.me-root')!
    const [origemX, origemY] = getComputedStyle(map).transformOrigin.split(' ').map(parseFloat)
    return { x: raiz.offsetLeft, y: raiz.offsetTop, origemX, origemY }
  }

  /**
   * Um ramo novo à esquerda ou em cima empurra o resto do mapa: move o quadro o mesmo tanto para o
   * outro lado, e a tela de ninguém pula quando outra pessoa mexe.
   */
  private segurarRaiz() {
    const { scaleVal: escala } = this.mind
    const antes = this.raiz
    const agora = this.medirRaiz()
    this.raiz = agora
    this.desenhos++
    if (!antes) return
    const dx = (agora.x - antes.x) * escala + (agora.origemX - antes.origemX) * (1 - escala)
    const dy = (agora.y - antes.y) * escala + (agora.origemY - antes.origemY) * (1 - escala)
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return
    this.empurrar(-dx, -dy)
  }

  /** O `move` da biblioteca não deixa o meio da tela sair de cima do mapa. */
  private empurrar(dx: number, dy: number) {
    const { map, scaleVal: escala } = this.mind
    const { e, f } = new DOMMatrix(map.style.transform)
    map.style.transform = `translate3d(${e + dx}px, ${f + dy}px, 0) scale(${escala})`
  }

  /** Os ramos fechados só nesta tela: não vão para a API. */
  private recolhidos() {
    const fechados = new Set<string>()
    const ver = (n: NodeObj) => {
      if (n.expanded === false) fechados.add(n.id)
      n.children?.forEach(ver)
    }
    ver(this.mind.nodeData)
    return fechados
  }

  private achar(id: string): Topic | null {
    try {
      return this.mind.findEle(id)
    } catch {
      // Dentro de um ramo recolhido.
      return null
    }
  }

  private avisarSelecao() {
    if (this.destruido) return
    const selecionados = this.mind.currentNodes.map((t) => t.nodeObj.id)
    const cores = new Set(selecionados.map((id) => this.local.nos.get(id)?.color ?? null))
    this.avisar({
      selecionados,
      soRaiz: selecionados.length === 1 && selecionados[0] === RAIZ,
      cor: cores.size === 1 ? [...cores][0] : null,
      ligacaoSelecionada: !!this.mind.currentArrow,
      ligando: this.ligandoDe !== null,
    })
  }

  private avisar(mudou: Partial<EstadoDoEditor> = {}) {
    if (this.destruido) return
    this.estado = {
      ...this.estado,
      ...mudou,
      gravacao: this.novaTentativa ? 'sem-conexao' : this.faltaGravar ? 'salvando' : 'salvo',
      podeDesfazer: this.feitos.length > 0,
      podeRefazer: this.desfeitos.length > 0,
      vazio: this.local.nos.size <= 1,
      zoom: Math.round(this.mind.scaleVal * 100),
      conteudo: this.local,
    }
    this.aoMudar(this.estado)
  }
}
