import { useQueryClient } from '@tanstack/react-query'
import { EditorContent } from '@tiptap/react'
import { BookMarked, Check, ChevronLeft, Eye, Lock, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import { ModalSalvarAlteracoes } from '@/components/comum/ModalSalvarAlteracoes'
import { Pagina } from '@/components/comum/Pagina'
import { Button } from '@/components/ui/button'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import {
  buscarDocumento,
  chaveDoDocumento,
  chaveDosDocumentos,
  excluirDocumento,
  marcarDiario,
  salvarDocumento,
  useArvoreDeDocumentos,
  type ConteudoDoDocumento,
  type Documento,
  type Visibilidade,
} from '@/lib/api/documentos'
import { mensagemDoErro } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import { subirImagem } from '@/lib/api/uploads'
import { avisar } from '@/lib/avisos'
import { quandoFoi } from '@/lib/datas'
import { TIPOS_DE_IMAGEM } from '@/lib/recortarImagem'
import { useEventoDaCampanha } from '@/lib/tempo-real/campanha'
import { useSaidaProtegida } from '@/lib/useSaidaProtegida'
import { cn } from '@/lib/utils'
import { TITULO_DO_DOCUMENTO_MAXIMO } from '@/features/campanhas/pagina/regrasDeDocumentos'
import { BarraDoEditor } from './BarraDoEditor'
import { Dica } from './Dica'
import { DocumentoIndisponivel } from './DocumentoIndisponivel'
import { ModalExcluirDocumento, ModalLink } from './ModaisDoDocumento'
import {
  linkDosDocumentos,
  mesmasPessoas,
  pastasDaArvore,
  problemaDaImagem,
  TEXTO_DO_PUBLICO,
  textoDoPrivado,
  textoDoPrivadoNaLeitura,
  textoDoSalvo,
} from './regras'
import { useEditorDoDocumento } from './useEditorDoDocumento'
import { Escolha } from '@/components/comum/Escolha'

const semAcesso = (erro: unknown) =>
  isApiError(erro) && (erro.status === 403 || erro.status === 404)

/** "Atualizado há 5 min", "Atualizado ontem", "Atualizado em 12/10/2026". */
function textoDoAtualizado(iso: string): string {
  const quando = quandoFoi(iso)
  return /^\d/.test(quando) ? `Atualizado em ${quando}` : `Atualizado ${quando}`
}

interface EditorDoDocumentoProps {
  inicial: Documento
  campanha: DetalheDaCampanha
  /**
   * Na janela de documentos da ficha: sem página em volta, e "voltar" (ou a exclusão) volta para a
   * lista da janela em vez de ir para a campanha.
   */
  naJanela?: { aoVoltar: () => void }
}

/**
 * A página do documento, igual ao protótipo. O dono edita (título, Privado/Público, pasta, texto)
 * e salva na mão (SALVAR ou Ctrl S); os outros só leem, com o autor no lugar dos controles.
 */
export function EditorDoDocumento({ inicial, campanha, naJanela }: EditorDoDocumentoProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const id = inicial.id
  const campanhaId = campanha.id
  const editavel = inicial.canEdit
  const voltar = linkDosDocumentos(campanhaId)

  // `base` é a versão carregada no editor; o resto é o que está na tela.
  const [base, setBase] = useState(inicial)
  const [titulo, setTitulo] = useState(inicial.title)
  const [visibilidade, setVisibilidade] = useState<Visibilidade>(inicial.visibility)
  const [quemVe, setQuemVe] = useState<string[]>(inicial.viewerIds ?? [])
  const [pastaId, setPastaId] = useState(inicial.folder?.id ?? '')
  const [conteudoMudou, setConteudoMudou] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [marcando, setMarcando] = useState(false)
  const [outraAba, setOutraAba] = useState(false)
  const [perdido, setPerdido] = useState(false)
  const [excluirAberto, setExcluirAberto] = useState(false)
  const [linkAberto, setLinkAberto] = useState(false)
  const [enviandoImagem, setEnviandoImagem] = useState(false)
  /** Na janela: "voltar para a lista" com mudança não salva pergunta antes. */
  const [saindoDaJanela, setSaindoDaJanela] = useState(false)
  const versao = useRef(0)
  const liberado = useRef(false)
  const arquivo = useRef<HTMLInputElement>(null)

  const sujo =
    editavel &&
    !perdido &&
    (conteudoMudou ||
      titulo !== base.title ||
      visibilidade !== base.visibility ||
      (visibilidade === 'private' && !mesmasPessoas(quemVe, base.viewerIds ?? [])) ||
      pastaId !== (base.folder?.id ?? ''))

  const editor = useEditorDoDocumento({
    conteudo: inicial.content,
    editavel,
    onMudou: () => {
      versao.current += 1
      setConteudoMudou(true)
    },
    onPedirLink: () => setLinkAberto(true),
  })

  const arvore = useArvoreDeDocumentos(campanhaId)
  const pastas = arvore.data ? pastasDaArvore(arvore.data.mine) : []
  // Antes da árvore chegar, a pasta atual já aparece no seletor.
  if (base.folder && !pastas.some((p) => p.id === base.folder?.id))
    pastas.push({ id: base.folder.id, nome: base.folder.name, nivel: 0 })

  const blocker = useSaidaProtegida(sujo, liberado)

  // O que os ouvintes e as respostas assíncronas precisam ler na hora em que chegam.
  const agora = useRef({ base, sujo, salvando, marcando })
  useEffect(() => {
    agora.current = { base, sujo, salvando, marcando }
  })

  const invalidar = () => {
    void queryClient.invalidateQueries({ queryKey: chaveDosDocumentos(campanhaId) })
    void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanhaId), exact: true })
  }

  const tratarErro = (e: unknown) => {
    if (semAcesso(e)) setPerdido(true)
    else avisar(mensagemDoErro(e), 'erro')
  }

  const carregar = (doc: Documento) => {
    setBase(doc)
    setTitulo(doc.title)
    setVisibilidade(doc.visibility)
    setQuemVe(doc.viewerIds ?? [])
    setPastaId(doc.folder?.id ?? '')
    setConteudoMudou(false)
    setOutraAba(false)
    editor?.commands.setContent(doc.content, { emitUpdate: false })
  }

  /** Busca a versão do servidor; com mudança local, só avisa que ela mudou em outra aba. */
  const recarregar = async () => {
    try {
      const doc = await queryClient.fetchQuery({
        queryKey: chaveDoDocumento(id),
        queryFn: ({ signal }) => buscarDocumento(id, signal),
        staleTime: 0,
      })
      const { base: atual, sujo: mudou } = agora.current
      if (doc.updatedAt === atual.updatedAt) {
        if (doc.isJournal !== atual.isJournal) setBase((b) => ({ ...b, isJournal: doc.isJournal }))
        return
      }
      if (mudou) setOutraAba(true)
      else carregar(doc)
    } catch (e) {
      if (semAcesso(e)) setPerdido(true)
    }
  }

  const sairPorExclusao = async (texto: string) => {
    liberado.current = true
    avisar(texto)
    invalidar()
    // Só depois de sair: com a página montada, tirar do cache buscaria o documento de novo.
    if (naJanela) {
      naJanela.aoVoltar()
      window.setTimeout(() => queryClient.removeQueries({ queryKey: chaveDoDocumento(id) }), 0)
      return
    }
    await navigate(voltar)
    queryClient.removeQueries({ queryKey: chaveDoDocumento(id) })
  }

  useEventoDaCampanha('DocumentChanged', (p) => {
    if (p.campaignId !== campanhaId || liberado.current) return
    const desteDocumento = p.itemType === 'document' && p.itemId === id
    const pastaDele =
      p.itemType === 'folder' &&
      p.action === 'deleted' &&
      !!agora.current.base.breadcrumb?.some((pasta) => pasta.id === p.itemId)
    if ((desteDocumento && p.action === 'deleted') || pastaDele) {
      void sairPorExclusao('Este documento foi excluído.')
      return
    }
    // A própria gravação também volta como evento: a resposta já trouxe a versão nova.
    const { salvando: gravando, marcando: marcandoAgora } = agora.current
    if (desteDocumento && !gravando && !marcandoAgora) void recarregar()
  })

  /** Grava tudo; devolve se deu certo (o modal de saída só sai depois de salvar). */
  const salvar = async (): Promise<boolean> => {
    if (!editor || agora.current.salvando) return false
    const versaoSalva = versao.current
    setSalvando(true)
    agora.current.salvando = true
    try {
      const doc = await salvarDocumento(id, {
        title: titulo.trim(),
        content: editor.getJSON() as ConteudoDoDocumento,
        visibility: visibilidade,
        folderId: pastaId || null,
        viewerIds: visibilidade === 'private' ? quemVe : [],
      })
      queryClient.setQueryData(chaveDoDocumento(id), doc)
      setBase(doc)
      setTitulo(doc.title)
      setVisibilidade(doc.visibility)
      setQuemVe(doc.viewerIds ?? [])
      setPastaId(doc.folder?.id ?? '')
      // O que foi digitado enquanto a gravação ia e voltava continua não salvo.
      setConteudoMudou(versao.current !== versaoSalva)
      setOutraAba(false)
      invalidar()
      return true
    } catch (e) {
      tratarErro(e)
      return false
    } finally {
      setSalvando(false)
      agora.current.salvando = false
    }
  }

  // Ctrl S (Cmd S no Mac) salva de qualquer lugar da página.
  const salvarAgora = useRef(salvar)
  useEffect(() => {
    salvarAgora.current = salvar
  })
  useEffect(() => {
    if (!editavel) return
    const tecla = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 's') return
      e.preventDefault()
      void salvarAgora.current()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [editavel])

  const souMestre = campanha.role === 'gm'
  const ehDiarioPossivel = editavel && souMestre
  const jogadores = campanha.players.filter((p) => p.userId !== base.owner.userId)
  const nomesDeQuemVe = jogadores.filter((p) => quemVe.includes(p.userId)).map((p) => p.name)
  const alternarQuemVe = (id: string) =>
    setQuemVe((v) => (v.includes(id) ? v.filter((outro) => outro !== id) : [...v, id]))
  const diarioLiberado = base.visibility === 'public' && visibilidade === 'public'

  const alternarDiario = async () => {
    setMarcando(true)
    agora.current.marcando = true
    try {
      const doc = await marcarDiario(id, !base.isJournal)
      setBase((b) => ({ ...b, isJournal: doc.isJournal, updatedAt: doc.updatedAt }))
      invalidar()
    } catch (e) {
      if (isApiError(e) && e.status === 409) {
        avisar(mensagemDoErro(e), 'erro')
        agora.current.marcando = false
        await recarregar()
      } else tratarErro(e)
    } finally {
      setMarcando(false)
      agora.current.marcando = false
    }
  }

  const excluir = async () => {
    try {
      await excluirDocumento(id)
    } catch (e) {
      if (!semAcesso(e)) throw e
      setPerdido(true)
      return
    }
    await sairPorExclusao(`Documento “${base.title}” excluído.`)
  }

  const aoEscolherImagem = async (e: ChangeEvent<HTMLInputElement>) => {
    const escolhido = e.target.files?.[0]
    e.target.value = ''
    if (!escolhido || !editor) return
    const problema = problemaDaImagem(escolhido)
    if (problema) {
      avisar(problema, 'erro')
      return
    }
    setEnviandoImagem(true)
    try {
      const { publicUrl } = await subirImagem(escolhido, 'document')
      editor.chain().focus().setImage({ src: publicUrl, alt: '' }).run()
    } catch (erro) {
      avisar(
        isApiError(erro)
          ? mensagemDoErro(erro)
          : 'Não foi possível enviar a imagem. Tente de novo.',
        'erro',
      )
    } finally {
      setEnviandoImagem(false)
    }
  }

  const aplicarLink = (url: string) => {
    setLinkAberto(false)
    if (!editor) return
    if (editor.state.selection.empty && !editor.isActive('link')) {
      editor
        .chain()
        .focus()
        .insertContent({ type: 'text', text: url, marks: [{ type: 'link', attrs: { href: url } }] })
        .run()
    } else editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
  }

  const removerLink = () => {
    setLinkAberto(false)
    editor?.chain().focus().extendMarkRange('link').unsetLink().run()
  }

  if (perdido)
    return naJanela ? (
      <div className="dv-janela-vazio">
        <b>Documento não encontrado</b>
        <span>Ele não existe mais ou você não tem permissão para vê-lo.</span>
        <Button type="button" size="linha" onClick={naJanela.aoVoltar}>
          VOLTAR PARA OS DOCUMENTOS
        </Button>
      </div>
    ) : (
      <DocumentoIndisponivel campanhaId={campanhaId} />
    )

  const voltarParaALista = () => {
    if (!naJanela) return
    if (sujo) setSaindoDaJanela(true)
    else naJanela.aoVoltar()
  }

  const tituloNaTela = (editavel ? titulo.trim() : base.title) || 'Sem título'
  const linkAtual = linkAberto ? ((editor?.getAttributes('link').href as string) ?? null) : null

  const conteudo = (
    <>
      <div className="flex flex-col gap-4">
        {naJanela ? (
          <button type="button" className="dv-voltar" onClick={voltarParaALista}>
            <ChevronLeft aria-hidden="true" size={16} strokeWidth={2} /> Voltar para os documentos
          </button>
        ) : (
          <Link to={voltar} className="dv-voltar">
            <ChevronLeft aria-hidden="true" size={16} strokeWidth={2} /> Voltar para a campanha
          </Link>
        )}
        <nav aria-label="Caminho" className="dv-caminho">
          {naJanela ? campanha.name : <Link to={voltar}>{campanha.name}</Link>} / Documentos
          {base.breadcrumb?.map((pasta) => (
            <span key={pasta.id}> / {pasta.name}</span>
          ))}
        </nav>

        {editavel ? (
          <>
            <div className="dv-cabecalho">
              <div className="dv-titulo-campo">
                <label htmlFor="d-tit" className="sr-only">
                  Título
                </label>
                <input
                  id="d-tit"
                  type="text"
                  className="dv-titulo"
                  value={titulo}
                  maxLength={TITULO_DO_DOCUMENTO_MAXIMO}
                  onChange={(e) => setTitulo(e.target.value)}
                />
              </div>
              <div className="dv-controles">
                <div role="group" aria-label="Visibilidade" className="flex gap-2">
                  <Dica texto="Só quem você escolher">
                    <button
                      type="button"
                      className="dv-opcao"
                      aria-pressed={visibilidade === 'private'}
                      onClick={() => setVisibilidade('private')}
                    >
                      <Lock aria-hidden="true" size={16} strokeWidth={1.6} /> Privado
                    </button>
                  </Dica>
                  <Dica texto="Todos da campanha">
                    <button
                      type="button"
                      className="dv-opcao"
                      aria-pressed={visibilidade === 'public'}
                      onClick={() => setVisibilidade('public')}
                    >
                      <Eye aria-hidden="true" size={16} strokeWidth={1.6} /> Público
                    </button>
                  </Dica>
                </div>
                {ehDiarioPossivel && (
                  <Dica
                    texto={
                      diarioLiberado
                        ? base.isJournal
                          ? 'O link "Ler o diário da campanha" abre este documento'
                          : 'Marcar como o diário da campanha'
                        : 'Só um documento público pode ser o diário'
                    }
                  >
                    <button
                      type="button"
                      role="switch"
                      aria-checked={base.isJournal}
                      disabled={!diarioLiberado || marcando}
                      onClick={() => void alternarDiario()}
                      className="dv-diario"
                    >
                      <BookMarked aria-hidden="true" size={16} strokeWidth={1.6} />
                      Diário da campanha
                      <span aria-hidden="true" className="dv-chave" />
                    </button>
                  </Dica>
                )}
                <Escolha
                  id="d-pasta"
                  rotulo="Pasta"
                  formato="lista"
                  className="dv-pasta"
                  valor={pastaId}
                  opcoes={[
                    ...pastas.map((p) => ({
                      valor: p.id,
                      rotulo: `${'\u00a0\u00a0\u00a0\u00a0'.repeat(p.nivel)}${p.nome}`,
                    })),
                    { valor: '', rotulo: 'Sem pasta' },
                  ]}
                  aoMudar={setPastaId}
                />
                <Button
                  type="button"
                  className="h-10"
                  onClick={() => void salvar()}
                  disabled={salvando}
                >
                  {salvando ? 'SALVANDO…' : sujo ? 'SALVAR •' : 'SALVAR'}
                </Button>
              </div>
            </div>
            {visibilidade === 'private' && jogadores.length > 0 && (
              <div role="group" aria-labelledby="d-quem-ve" className="dv-quem-ve">
                <span id="d-quem-ve">Quem mais vê</span>
                <div className="dv-pessoas">
                  {jogadores.map((p) => (
                    <button
                      key={p.userId}
                      type="button"
                      className="dv-pessoa"
                      aria-pressed={quemVe.includes(p.userId)}
                      onClick={() => alternarQuemVe(p.userId)}
                    >
                      <Avatar
                        nome={p.name}
                        url={p.avatarUrl}
                        className="size-7 text-xs text-tinta"
                      />
                      <span>{p.name}</span>
                      {quemVe.includes(p.userId) && (
                        <Check aria-hidden="true" size={16} strokeWidth={2} className="flex-none" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <span className="dv-ajuda">
              {visibilidade === 'public'
                ? TEXTO_DO_PUBLICO
                : textoDoPrivado(souMestre, nomesDeQuemVe)}
            </span>
            {outraAba && (
              <p role="status" className="dv-alerta">
                Este documento foi alterado em outra aba. Salvar aqui sobrescreve.
              </p>
            )}
          </>
        ) : (
          <>
            <div className="dv-cabecalho">
              <h1 className="dv-titulo dv-titulo-leitura">{base.title}</h1>
              <div className="dv-autor">
                <Avatar nome={base.owner.name} url={base.owner.avatarUrl} />
                <span className="flex flex-col leading-5">
                  <span className="text-[15px] text-muted-foreground">Escrito por</span>
                  <b>{base.owner.name}</b>
                </span>
              </div>
            </div>
            {base.visibility === 'private' && (
              <span className="dv-ajuda">{textoDoPrivadoNaLeitura(souMestre, nomesDeQuemVe)}</span>
            )}
          </>
        )}

        <div className="flex flex-col gap-2.5">
          {editavel && editor && (
            <BarraDoEditor
              editor={editor}
              onLink={() => setLinkAberto(true)}
              onImagem={() => arquivo.current?.click()}
              enviandoImagem={enviandoImagem}
            />
          )}
          <div className="dv-papel">
            <div className="dv-texto dv-folha">
              <EditorContent editor={editor} />
            </div>
          </div>
        </div>

        <div className="dv-rodape">
          {editavel ? (
            <span className={cn('dv-status', sujo && 'sujo')} aria-live="polite">
              <span aria-hidden="true" className="dv-ponto" />
              {sujo ? 'Alterações não salvas' : textoDoSalvo(base.updatedAt)}
            </span>
          ) : (
            <span>{textoDoAtualizado(base.updatedAt)}</span>
          )}
          {editavel && (
            <Button type="button" variant="perigo" onClick={() => setExcluirAberto(true)}>
              <Trash2 aria-hidden="true" size={16} strokeWidth={1.8} /> EXCLUIR DOCUMENTO
            </Button>
          )}
        </div>
      </div>

      {editavel && (
        <>
          <input
            ref={arquivo}
            type="file"
            accept={TIPOS_DE_IMAGEM.join(',')}
            className="hidden"
            tabIndex={-1}
            onChange={(e) => void aoEscolherImagem(e)}
          />
          <ModalLink
            aberto={linkAberto}
            atual={linkAtual}
            onFechar={() => setLinkAberto(false)}
            onAplicar={aplicarLink}
            onRemover={removerLink}
          />
          <ModalExcluirDocumento
            aberto={excluirAberto}
            titulo={tituloNaTela}
            onFechar={() => setExcluirAberto(false)}
            onExcluir={excluir}
          />
          <ModalSalvarAlteracoes
            aberto={blocker.state === 'blocked' || saindoDaJanela}
            pergunta="Salvar as alterações?"
            texto={
              <>
                Você mudou <b className="text-tinta">{tituloNaTela}</b> e ainda não salvou. Se sair
                agora sem salvar, as mudanças se perdem.
              </>
            }
            salvando={salvando}
            onContinuar={() => {
              if (saindoDaJanela) setSaindoDaJanela(false)
              else blocker.reset?.()
            }}
            onDescartar={() => {
              if (!saindoDaJanela) {
                blocker.proceed?.()
                return
              }
              setSaindoDaJanela(false)
              naJanela?.aoVoltar()
            }}
            onSalvar={async () => {
              const salvou = await salvar()
              if (saindoDaJanela) {
                setSaindoDaJanela(false)
                if (salvou) naJanela?.aoVoltar()
              } else if (salvou) blocker.proceed?.()
              else blocker.reset?.()
            }}
          />
        </>
      )}
    </>
  )

  return naJanela ? (
    <div className="dv-pagina dv-na-janela">{conteudo}</div>
  ) : (
    <Pagina className="dv-pagina max-w-[1024px]">{conteudo}</Pagina>
  )
}
