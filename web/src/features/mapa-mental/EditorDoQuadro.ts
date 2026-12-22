import type { NodeChange } from '@xyflow/react'
import {
  mudarMapaMental,
  TEXTO_MAXIMO,
  type LigacaoDoMapaMental,
  type MapaMental,
  type MudancaDoMapaMental,
  type NoDoMapaMental,
} from '@/lib/api/mapasMentais'
import { isApiError } from '@/lib/api/problem'
import {
  aplicar,
  aplicarDaApi,
  conteudoDe,
  diferenca,
  paraApi,
  vazia,
  type Conteudo,
  type Diferenca,
} from './conteudo'
import {
  caixaDeTodas,
  centro,
  contem,
  encosta,
  TAMANHO_DO_BALAO,
  type Caixa,
  type Lado,
  type Ponto,
} from './geometria'

export interface EstadoDoEditor {
  /** O conteúdo como está na tela, com o que ainda não foi gravado. */
  conteudo: Conteudo
  /** `salvo`, `salvando`, ou `sem-conexao` (tentando de novo). */
  gravacao: 'salvo' | 'salvando' | 'sem-conexao'
  podeDesfazer: boolean
  podeRefazer: boolean
  selecionados: ReadonlySet<string>
  ligacoesSelecionadas: ReadonlySet<string>
  /** O item ou a ligação com o texto aberto. */
  escrevendo: string | null
  /** O tamanho de cada item na tela. */
  medidas: ReadonlyMap<string, Tamanho>
  /** Onde os itens estão no meio de um arrasto (ou de um puxão no canto), ainda sem gravar. */
  emTransito: ReadonlyMap<string, Partial<Caixa>>
}

interface Tamanho {
  width: number
  height: number
}

const PASSOS_NO_HISTORICO = 100
const ESPERA_MAXIMA_MS = 15_000
/** Enquanto a tela não mediu o item. */
const TAMANHO_PROVAVEL: Tamanho = { width: 160, height: 44 }
const LARGURA_DO_CARD = 200
/** Entre um item e o que nasce ligado nele. */
const VAO = 80
const FOLGA_ENTRE_ITENS = 16
const DESVIO_DA_COPIA = 24

const VAZIO: ReadonlySet<string> = new Set()
const inteiro = Math.round

const NO_VAZIO = {
  text: '',
  width: null,
  height: null,
  color: null,
  note: null,
  link: null,
  image: null,
  shape: null,
  size: null,
  points: null,
} satisfies Partial<NoDoMapaMental>

/** O que foi copiado, para colar neste ou em outro mapa da mesma aba. */
let copiado: { nos: NoDoMapaMental[]; ligacoes: LigacaoDoMapaMental[]; vezes: number } | null = null

/**
 * O estado do quadro compartilhado, fora do React (`assinar` e `ver`). Cada mudança local vai para a
 * API na hora, uma de cada vez; as dos outros chegam pelo hub e entram por baixo das locais que ainda
 * não foram gravadas. O desfazer é só do que a própria pessoa fez.
 */
export class EditorDoQuadro {
  podeEditar: boolean
  private readonly mapa: Pick<MapaMental, 'id' | 'campaignId'>
  private readonly ouvintes: { aoRecusar: (erro: unknown) => void; recarregar: () => void }
  private readonly assinantes = new Set<() => void>()
  private estado: EstadoDoEditor

  /** O último conteúdo confirmado pela API, e a versão dele. */
  private servidor: Conteudo
  private versao: number
  /** A mudança que está indo para a API agora. */
  private voo: Diferenca | null = null
  private feitos: { ida: Diferenca; volta: Diferenca }[] = []
  private desfeitos: { ida: Diferenca; volta: Diferenca }[] = []
  private falhas = 0
  private novaTentativa = 0
  /** Os itens sendo arrastados, de onde saíram e o que vai junto com eles. */
  private levando = new Map<string, { origem: Ponto; dentro: (Ponto & { id: string })[] }>()

  constructor(
    mapa: MapaMental,
    podeEditar: boolean,
    ouvintes: { aoRecusar: (erro: unknown) => void; recarregar: () => void },
  ) {
    this.mapa = mapa
    this.podeEditar = podeEditar
    this.ouvintes = ouvintes
    this.versao = mapa.version
    this.servidor = conteudoDe(mapa)
    this.estado = {
      conteudo: this.servidor,
      gravacao: 'salvo',
      podeDesfazer: false,
      podeRefazer: false,
      selecionados: VAZIO,
      ligacoesSelecionadas: VAZIO,
      escrevendo: null,
      medidas: new Map(),
      emTransito: new Map(),
    }
  }

  // ---- Para o React ----

  assinar = (ouvir: () => void) => {
    this.assinantes.add(ouvir)
    return () => void this.assinantes.delete(ouvir)
  }
  ver = () => this.estado

  private avisar(mudou: Partial<EstadoDoEditor> = {}) {
    this.estado = {
      ...this.estado,
      ...mudou,
      gravacao: this.novaTentativa ? 'sem-conexao' : this.faltaGravar(mudou) ? 'salvando' : 'salvo',
      podeDesfazer: this.feitos.length > 0,
      podeRefazer: this.desfeitos.length > 0,
    }
    this.assinantes.forEach((ouvir) => ouvir())
  }

  private get local() {
    return this.estado.conteudo
  }

  /** Há mudança que a API ainda não confirmou. */
  faltaGravar({ conteudo = this.local }: Partial<EstadoDoEditor> = {}) {
    return this.voo !== null || !vazia(diferenca(this.servidor, conteudo))
  }

  permitirEditar(pode: boolean) {
    if (this.podeEditar === pode) return
    this.podeEditar = pode
    this.levando.clear()
    this.avisar({ escrevendo: null, emTransito: new Map() })
  }

  // ---- O que vem da API ----

  receber(mudanca: MudancaDoMapaMental) {
    if (mudanca.version <= this.versao) return
    // Um aviso se perdeu ou veio fora de ordem.
    if (mudanca.version > this.versao + 1) return this.ouvintes.recarregar()
    this.trocarServidor(aplicarDaApi(this.servidor, mudanca), mudanca.version)
  }

  receberInteiro(mapa: MapaMental) {
    if (mapa.version > this.versao) this.trocarServidor(conteudoDe(mapa), mapa.version)
  }

  /** Põe a mudança dos outros por baixo do que ainda é só local. */
  private trocarServidor(novo: Conteudo, versao: number, pousou = false) {
    const soLocal = diferenca(this.base(), this.local)
    this.servidor = novo
    this.versao = Math.max(versao, this.versao)
    if (pousou) this.voo = null
    this.mostrar(aplicar(this.base(), soLocal))
  }

  /** O que a API tem, contando com a mudança que está a caminho. */
  private base() {
    return this.voo ? aplicar(this.servidor, this.voo) : this.servidor
  }

  /** Troca o conteúdo da tela, soltando o que sumiu dele. */
  private mostrar(conteudo: Conteudo, mudou: Partial<EstadoDoEditor> = {}) {
    const novo = { ...this.estado, ...mudou }
    const so = (ids: ReadonlySet<string>, lista: ReadonlyMap<string, unknown>) =>
      [...ids].every((id) => lista.has(id)) ? ids : new Set([...ids].filter((id) => lista.has(id)))
    const existe = (id: string) => conteudo.nos.has(id) || conteudo.ligacoes.has(id)
    this.avisar({
      ...mudou,
      conteudo,
      selecionados: so(novo.selecionados, conteudo.nos),
      ligacoesSelecionadas: so(novo.ligacoesSelecionadas, conteudo.ligacoes),
      escrevendo: novo.escrevendo && existe(novo.escrevendo) ? novo.escrevendo : null,
    })
  }

  // ---- Mudar o conteúdo ----

  private registrar(novo: Conteudo, mudou: Partial<EstadoDoEditor> = {}) {
    if (!this.podeEditar) return
    const ida = diferenca(this.local, novo)
    if (vazia(ida)) return this.avisar(mudou)
    this.feitos.push({ ida, volta: diferenca(novo, this.local) })
    if (this.feitos.length > PASSOS_NO_HISTORICO) this.feitos.shift()
    this.desfeitos = []
    this.mostrar(novo, mudou)
    this.enviar()
  }

  private andarNoHistorico(
    de: typeof this.feitos,
    para: typeof this.feitos,
    qual: 'ida' | 'volta',
  ) {
    if (!this.podeEditar) return
    const passo = de.pop()
    if (!passo) return
    para.push(passo)
    this.mostrar(aplicar(this.local, passo[qual]))
    this.enviar()
  }
  desfazer = () => this.andarNoHistorico(this.feitos, this.desfeitos, 'volta')
  refazer = () => this.andarNoHistorico(this.desfeitos, this.feitos, 'ida')

  mudarItens(ids: Iterable<string>, mudou: Partial<NoDoMapaMental>) {
    const nos = new Map(this.local.nos)
    for (const id of ids) {
      const no = nos.get(id)
      if (no) nos.set(id, { ...no, ...mudou })
    }
    this.registrar({ ...this.local, nos })
  }

  mudarItem = (id: string, mudou: Partial<NoDoMapaMental>) => this.mudarItens([id], mudou)

  mudarLigacoes(ids: Iterable<string>, mudou: Partial<LigacaoDoMapaMental>) {
    const ligacoes = new Map(this.local.ligacoes)
    for (const id of ids) {
      const ligacao = ligacoes.get(id)
      if (ligacao) ligacoes.set(id, { ...ligacao, ...mudou })
    }
    this.registrar({ ...this.local, ligacoes })
  }

  /** Cria um item (já selecionado), ligado a outro se vier `ligadoA`. Devolve o id. */
  criar(
    no: Partial<NoDoMapaMental> & Pick<NoDoMapaMental, 'type' | 'x' | 'y'>,
    { escrever = false, ligadoA }: { escrever?: boolean; ligadoA?: string } = {},
  ) {
    const id = crypto.randomUUID()
    const largura = no.type === 'card' ? LARGURA_DO_CARD : null
    const novo = { ...NO_VAZIO, width: largura, ...no, id, order: this.ordemDaPonta('frente') }
    novo.x = inteiro(novo.x)
    novo.y = inteiro(novo.y)
    const ligacoes = new Map(this.local.ligacoes)
    if (ligadoA) {
      const ligacao = this.novaLigacao(ligadoA, id, true)
      ligacoes.set(ligacao.id, ligacao)
    }
    this.registrar(
      { nos: new Map(this.local.nos).set(id, novo), ligacoes },
      {
        selecionados: no.type === 'drawing' ? VAZIO : new Set([id]),
        ligacoesSelecionadas: VAZIO,
        escrevendo: escrever ? id : null,
      },
    )
    return id
  }

  /** Um card novo ligado a este, no primeiro lugar livre daquele lado. */
  criarAoLado(id: string, lado: Lado = this.ladoLivre(id)) {
    const de = this.caixa(id)
    if (!de || this.local.nos.get(id)?.type === 'comment') return
    const novo = { width: LARGURA_DO_CARD, height: TAMANHO_PROVAVEL.height }
    const meio = centro(de)
    const naHorizontal = lado === 'esquerda' || lado === 'direita'
    const lugar: Caixa = {
      ...novo,
      x: naHorizontal
        ? lado === 'direita'
          ? de.x + de.width + VAO
          : de.x - VAO - novo.width
        : meio.x - novo.width / 2,
      y: naHorizontal
        ? meio.y - novo.height / 2
        : lado === 'baixo'
          ? de.y + de.height + VAO
          : de.y - VAO - novo.height,
    }
    const outros = [...this.local.nos.values()]
      .filter((n) => n.type !== 'frame' && n.type !== 'comment')
      .map((n) => this.caixa(n.id)!)
    for (;;) {
      const naFrente = outros.find((c) => encosta(lugar, c, FOLGA_ENTRE_ITENS - 1))
      if (!naFrente) break
      if (naHorizontal) lugar.y = naFrente.y + naFrente.height + FOLGA_ENTRE_ITENS
      else lugar.x = naFrente.x + naFrente.width + FOLGA_ENTRE_ITENS
    }
    this.criar({ type: 'card', x: lugar.x, y: lugar.y }, { escrever: true, ligadoA: id })
  }

  /** O ramo segue para longe de quem já está ligado neste item. */
  private ladoLivre(id: string): Lado {
    const veioDe = [...this.local.ligacoes.values()].find((l) => l.to === id)
    const [pai, eu] = [veioDe && this.caixa(veioDe.from), this.caixa(id)]
    return pai && eu && centro(pai).x > centro(eu).x ? 'esquerda' : 'direita'
  }

  private novaLigacao(from: string, to: string, plain: boolean): LigacaoDoMapaMental {
    return {
      id: crypto.randomUUID(),
      from,
      to,
      label: '',
      bidirectional: false,
      plain,
      color: null,
    }
  }

  ligar(de: string, para: string) {
    const [a, b] = [this.local.nos.get(de), this.local.nos.get(para)]
    if (!a || !b || a === b || a.type === 'comment' || b.type === 'comment') return
    const nova = this.novaLigacao(de, para, false)
    this.registrar(
      { ...this.local, ligacoes: new Map(this.local.ligacoes).set(nova.id, nova) },
      { selecionados: VAZIO, ligacoesSelecionadas: new Set([nova.id]) },
    )
  }

  private semItens(ids: ReadonlySet<string>, ligacoesFora: ReadonlySet<string> = VAZIO): Conteudo {
    return {
      nos: new Map([...this.local.nos].filter(([id]) => !ids.has(id))),
      ligacoes: new Map(
        [...this.local.ligacoes].filter(
          ([id, l]) => !ligacoesFora.has(id) && !ids.has(l.from) && !ids.has(l.to),
        ),
      ),
    }
  }

  apagar = (id: string) => this.registrar(this.semItens(new Set([id])))

  apagarSelecao = () => {
    const { selecionados, ligacoesSelecionadas } = this.estado
    this.registrar(this.semItens(selecionados, ligacoesSelecionadas))
  }

  private ordemDaPonta(ponta: 'frente' | 'tras') {
    const ordens = [...this.local.nos.values()].map((n) => n.order)
    if (!ordens.length) return 0
    return ponta === 'frente' ? Math.max(...ordens) + 1 : Math.min(...ordens) - 1
  }

  /** Por cima (ou por baixo) de todos, sem mudar a ordem entre os selecionados. */
  levarPara(ponta: 'frente' | 'tras') {
    const nos = new Map(this.local.nos)
    const escolhidos = [...this.estado.selecionados]
      .flatMap((id) => nos.get(id) ?? [])
      .sort((a, b) => a.order - b.order)
    const primeira =
      ponta === 'frente'
        ? this.ordemDaPonta(ponta)
        : this.ordemDaPonta(ponta) - escolhidos.length + 1
    escolhidos.forEach((n, i) => nos.set(n.id, { ...n, order: primeira + i }))
    this.registrar({ ...this.local, nos })
  }

  /** A conversa de um comentário não se copia: o balão fica de fora. */
  copiar = () => {
    const ids = this.estado.selecionados
    const nos = [...ids]
      .flatMap((id) => this.local.nos.get(id) ?? [])
      .filter((n) => n.type !== 'comment')
      .sort((a, b) => a.order - b.order)
    if (!nos.length) return false
    copiado = {
      nos,
      ligacoes: [...this.local.ligacoes.values()].filter((l) => ids.has(l.from) && ids.has(l.to)),
      vezes: 0,
    }
    return true
  }

  /** `meio`: onde colar, se o lugar de onde veio não estiver à vista. */
  colar(vista?: Caixa) {
    if (!copiado || !this.podeEditar) return
    const { nos: itens, ligacoes: linhas } = copiado
    const deOnde = caixaDeTodas(itens.map((n) => ({ ...TAMANHO_PROVAVEL, ...semNulos(n) })))!
    let passo = { x: ++copiado.vezes * DESVIO_DA_COPIA, y: copiado.vezes * DESVIO_DA_COPIA }
    if (vista && !encosta(vista, deOnde)) {
      const [a, b] = [centro(deOnde), centro(vista)]
      passo = { x: b.x - a.x + passo.x, y: b.y - a.y + passo.y }
    }
    const novos = new Map(itens.map((n) => [n.id, crypto.randomUUID() as string]))
    const nos = new Map(this.local.nos)
    const ligacoes = new Map(this.local.ligacoes)
    let order = this.ordemDaPonta('frente')
    for (const n of itens) {
      const id = novos.get(n.id)!
      const [x, y] = [inteiro(n.x + passo.x), inteiro(n.y + passo.y)]
      nos.set(id, { ...n, id, order: order++, x, y })
    }
    for (const l of linhas) {
      const id = crypto.randomUUID()
      ligacoes.set(id, { ...l, id, from: novos.get(l.from)!, to: novos.get(l.to)! })
    }
    this.registrar(
      { nos, ligacoes },
      { selecionados: new Set(novos.values()), ligacoesSelecionadas: VAZIO },
    )
  }

  duplicar = () => {
    const antes = copiado
    if (this.copiar()) this.colar()
    copiado = antes
  }

  // ---- Escrever ----

  escrever = (id: string) => {
    const tipo = this.local.nos.get(id)?.type
    if (!this.podeEditar || tipo === 'drawing' || tipo === 'comment') return
    this.avisar({ escrevendo: id })
  }

  /** Fecha o texto de um item ou de uma ligação. Um texto solto vazio some. */
  terminarDeEscrever(id: string, texto: string) {
    const text = texto.trim().slice(0, TEXTO_MAXIMO)
    const escrevendo = this.estado.escrevendo === id ? null : this.estado.escrevendo
    const no = this.local.nos.get(id)
    const ligacao = this.local.ligacoes.get(id)
    if (no?.type === 'text' && !text) this.registrar(this.semItens(new Set([id])), { escrevendo })
    else if (no)
      this.registrar(
        { ...this.local, nos: new Map(this.local.nos).set(id, { ...no, text }) },
        { escrevendo },
      )
    else if (ligacao) {
      const ligacoes = new Map(this.local.ligacoes).set(id, { ...ligacao, label: text })
      this.registrar({ ...this.local, ligacoes }, { escrevendo })
    }
  }

  // ---- Selecionar, medir e mover ----

  selecionar(ids: Iterable<string>, ligacoes: Iterable<string> = []) {
    this.avisar({ selecionados: new Set(ids), ligacoesSelecionadas: new Set(ligacoes) })
  }
  selecionarTudo = () => this.selecionar(this.local.nos.keys())

  mudarSelecaoDasLigacoes(mudancas: { id: string; selected: boolean }[]) {
    if (!mudancas.length) return
    const ligacoesSelecionadas = new Set(this.estado.ligacoesSelecionadas)
    for (const { id, selected } of mudancas)
      if (selected) ligacoesSelecionadas.add(id)
      else ligacoesSelecionadas.delete(id)
    this.avisar({ ligacoesSelecionadas })
  }

  /** O que o React Flow diz que mudou nos itens: a seleção, o tamanho na tela e o arrasto. */
  mudarNaTela(mudancas: NodeChange[]) {
    const selecionados = new Set(this.estado.selecionados)
    const medidas = new Map(this.estado.medidas)
    const emTransito = new Map(this.estado.emTransito)
    const movidos = new Map<string, Ponto>()
    let soltou = false
    for (const m of mudancas) {
      if (m.type === 'select') {
        if (m.selected) selecionados.add(m.id)
        else selecionados.delete(m.id)
      } else if (m.type === 'dimensions' && m.dimensions) {
        medidas.set(m.id, m.dimensions)
        if (m.resizing) emTransito.set(m.id, { ...emTransito.get(m.id), ...m.dimensions })
      } else if (m.type === 'position') {
        if (m.position) movidos.set(m.id, m.position)
        soltou ||= m.dragging === false
      }
    }
    if (this.podeEditar) {
      for (const [id, { x, y }] of movidos) {
        this.levarOQueEstaDentro(id, { x, y }, movidos, emTransito)
        emTransito.set(id, { ...emTransito.get(id), x, y })
      }
    }
    this.avisar({ selecionados, medidas, emTransito })
    if (soltou) this.gravarTransito()
  }

  /** Arrastar uma moldura leva junto o que está dentro dela; os outros itens, os comentários presos neles. */
  private levarOQueEstaDentro(
    id: string,
    agora: Ponto,
    movidos: ReadonlyMap<string, Ponto>,
    emTransito: Map<string, Partial<Caixa>>,
  ) {
    const item = this.local.nos.get(id)
    // Com um tamanho em trânsito, o canto está sendo puxado: o item muda, o conteúdo fica.
    if (!item || item.type === 'comment' || emTransito.get(id)?.width !== undefined) return
    let carga = this.levando.get(id)
    if (!carga) {
      const area = this.caixa(id, false)!
      const dentro = [...this.local.nos.values()].filter((n) => {
        if (n.id === id) return false
        if (n.type === 'comment') return contem(area, { x: n.x, y: n.y + TAMANHO_DO_BALAO })
        return (
          item.type === 'frame' &&
          contem(area, centro(this.caixa(n.id, false)!)) &&
          // Duas molduras uma sobre a outra: só a menor vai dentro da maior.
          (n.type !== 'frame' || (n.width ?? 0) * (n.height ?? 0) < area.width * area.height)
        )
      })
      carga = { origem: { x: item.x, y: item.y }, dentro }
      this.levando.set(id, carga)
    }
    for (const levado of carga.dentro) {
      if (movidos.has(levado.id)) continue
      emTransito.set(levado.id, {
        x: levado.x + agora.x - carga.origem.x,
        y: levado.y + agora.y - carga.origem.y,
      })
    }
  }

  private gravarTransito() {
    const nos = new Map(this.local.nos)
    for (const [id, { x, y, width, height }] of this.estado.emTransito) {
      const no = nos.get(id)
      if (!no) continue
      nos.set(id, {
        ...no,
        ...(x !== undefined && y !== undefined && { x: inteiro(x), y: inteiro(y) }),
        ...(width !== undefined && { width: Math.max(1, inteiro(width)) }),
        ...(height !== undefined && { height: Math.max(1, inteiro(height)) }),
      })
    }
    this.levando.clear()
    const parado = { emTransito: new Map() }
    if (this.podeEditar) this.registrar({ ...this.local, nos }, parado)
    else this.avisar(parado)
  }

  /** Soltou o canto do item. */
  terminarTamanho = () => this.gravarTransito()

  /** O lugar e o tamanho do item na tela, no espaço do quadro. */
  caixa(id: string, comTransito = true): Caixa | null {
    const no = this.local.nos.get(id)
    if (!no) return null
    const { width, height } = this.estado.medidas.get(id) ?? {
      ...TAMANHO_PROVAVEL,
      ...semNulos(no),
    }
    const { x, y } = no
    return { x, y, width, height, ...(comTransito && this.estado.emTransito.get(id)) }
  }

  // ---- Gravar ----

  /** Espera a API ter este item. `false`: ele foi apagado (ou recusado) antes. */
  gravado(id: string) {
    return new Promise<boolean>((pronto) => {
      const conferir = () => {
        const naApi = this.servidor.nos.has(id)
        if (!naApi && this.local.nos.has(id)) return
        parar()
        pronto(naApi)
      }
      const parar = this.assinar(conferir)
      conferir()
    })
  }

  private enviar() {
    if (this.voo || this.novaTentativa) return this.avisar()
    const mudou = diferenca(this.servidor, this.local)
    if (vazia(mudou)) return this.avisar()
    this.voo = mudou
    this.avisar()
    mudarMapaMental(this.mapa.campaignId, this.mapa.id, paraApi(mudou, this.local)).then(
      (resposta) => this.pousar(resposta),
      (erro: unknown) => this.falhou(erro),
    )
  }

  private pousar(resposta: MudancaDoMapaMental) {
    this.falhas = 0
    const pulou = resposta.version > this.versao + 1
    // O aviso do hub com esta mesma mudança pode ter chegado antes da resposta.
    const servidor =
      resposta.version > this.versao ? aplicarDaApi(this.servidor, resposta) : this.servidor
    // Com avisos no meio faltando, a versão fica como está: o mapa inteiro, que vem a seguir, vale.
    this.trocarServidor(servidor, pulou ? this.versao : resposta.version, true)
    if (pulou) this.ouvintes.recarregar()
    this.enviar()
  }

  private falhou(erro: unknown) {
    this.voo = null
    const recusou = isApiError(erro) && erro.status >= 400 && erro.status < 500
    // 401: a sessão está sendo renovada; 429: espera a vez.
    if (recusou && erro.status !== 401 && erro.status !== 429) {
      this.feitos = []
      this.desfeitos = []
      this.mostrar(this.servidor)
      this.ouvintes.aoRecusar(erro)
      return
    }
    const espera = Math.min(1000 * 2 ** this.falhas++, ESPERA_MAXIMA_MS)
    this.novaTentativa = window.setTimeout(() => {
      this.novaTentativa = 0
      this.enviar()
    }, espera)
    this.avisar()
  }
}

const semNulos = ({ x, y, width, height }: NoDoMapaMental) => ({
  x,
  y,
  ...(width !== null && { width }),
  ...(height !== null && { height }),
})
