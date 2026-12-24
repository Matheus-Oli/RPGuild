import { useQueryClient } from '@tanstack/react-query'
import {
  ChevronRight,
  FileText,
  Folder,
  FolderPlus,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  X,
  Check,
  FilePlus,
  FileUp,
  LoaderCircle,
} from 'lucide-react'
import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import {
  chaveDosDocumentos,
  criarDocumento,
  criarPasta,
  moverItem,
  renomearPasta,
  type ItemMovido,
  type NoDaArvore,
  type NoDeDocumento,
} from '@/lib/api/documentos'
import { mensagemDoErro } from '@/lib/api/formulario'
import { useAbrirDocumentoNaJanela } from '@/features/documentos/abrirNaJanela'
import { TIPOS_PARA_IMPORTAR } from '@/features/documentos/arquivos/tipos'
import { avisar } from '@/lib/avisos'
import { quandoFoi } from '@/lib/datas'
import { cn } from '@/lib/utils'
import {
  NIVEL_MAXIMO_DE_PASTA,
  NOME_DA_PASTA_MAXIMO,
  TITULO_DO_DOCUMENTO_MAXIMO,
  contarItens,
  type AlvoDaExclusao,
} from './regrasDeDocumentos'

/** A etiqueta de um documento: "Diário", "Público", "Compartilhado" (privado com escolhidos) ou "Privado". */
export function EtiquetasDoDocumento({ doc, diario }: { doc: NoDeDocumento; diario: boolean }) {
  const [classe, rotulo] =
    doc.visibility === 'public'
      ? ['publico', 'Público']
      : doc.shared
        ? ['compartilhado', 'Compartilhado']
        : ['privado', 'Privado']
  return (
    <>
      {diario && <span className="dc-tag diario">Diário</span>}
      <span className={cn('dc-tag', classe)}>{rotulo}</span>
    </>
  )
}

/**
 * Uma linha de documento que leva ao documento. Na janela de documentos da ficha, abre ali mesmo.
 */
export function LinhaDeDocumento({
  campanhaId,
  doc,
  diario,
  className,
  grip,
}: {
  campanhaId: string
  doc: NoDeDocumento
  diario: boolean
  className?: string
  grip?: boolean
}) {
  const abrirNaJanela = useAbrirDocumentoNaJanela()
  const conteudo = (
    <>
      <span className="dc-ico">
        <FileText aria-hidden="true" size={18} strokeWidth={1.6} />
      </span>
      <span className="dc-nome">{doc.title}</span>
      <span className="dc-meta max-sm:hidden">{quandoFoi(doc.updatedAt)}</span>
      <EtiquetasDoDocumento doc={doc} diario={diario} />
      {grip && (
        <span className="dc-grip" aria-hidden="true">
          <GripVertical size={16} strokeWidth={1.6} />
        </span>
      )}
    </>
  )
  if (abrirNaJanela)
    return (
      <button
        type="button"
        draggable={false}
        className={cn('dc-linha dc-arq', className)}
        onClick={() => abrirNaJanela(doc.id)}
      >
        {conteudo}
      </button>
    )
  return (
    <Link
      to={`/campanhas/${campanhaId}/documentos/${doc.id}`}
      draggable={false}
      className={cn('dc-linha dc-arq', className)}
    >
      {conteudo}
    </Link>
  )
}

interface Adicionando {
  pai: string | null
  etapa: 'escolher' | 'nomear'
  tipo: 'folder' | 'document'
}

interface ArvoreProps {
  campanhaId: string
  nos: NoDaArvore[]
  /** A busca ativa: abre as pastas com resultado e esconde o que edita a árvore. */
  termo: string
  diarioId: string | null
  onErro: (mensagem: string | null) => void
  onExcluir: (alvo: AlvoDaExclusao) => void
}

/**
 * A árvore do próprio usuário: pastas até 2 níveis, "Adicionar" em cada nível, renomear, excluir e
 * arrastar para reordenar ou mover (o `POST .../documents/move`).
 */
export function ArvoreDeDocumentos({
  campanhaId,
  nos,
  termo,
  diarioId,
  onErro,
  onExcluir,
}: ArvoreProps) {
  const queryClient = useQueryClient()
  const buscando = termo.length > 0
  const [abertas, setAbertas] = useState<Set<string>>(() => new Set())
  const [adicionando, setAdicionando] = useState<Adicionando | null>(null)
  const [nome, setNome] = useState('')
  const [renomeando, setRenomeando] = useState<{ id: string; nome: string } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [arrastando, setArrastando] = useState<string | null>(null)
  const [alvo, setAlvo] = useState<string | null>(null)
  const item = useRef<ItemMovido | null>(null)
  /** O arquivo que está sendo importado, e em que pasta. */
  const [importando, setImportando] = useState<{ pai: string | null; nome: string } | null>(null)
  const arquivo = useRef<HTMLInputElement>(null)
  const pastaDoArquivo = useRef<string | null>(null)
  const abrirNaJanela = useAbrirDocumentoNaJanela()
  const navigate = useNavigate()

  const recarregar = () =>
    queryClient.invalidateQueries({ queryKey: chaveDosDocumentos(campanhaId) })

  const alternar = (id: string) =>
    setAbertas((a) => {
      const nova = new Set(a)
      if (nova.has(id)) nova.delete(id)
      else nova.add(id)
      return nova
    })

  const abrirPasta = (id: string | null) => {
    if (id) setAbertas((a) => new Set(a).add(id))
  }

  const cancelarAdicao = () => {
    setAdicionando(null)
    setNome('')
  }

  const criar = async (e: FormEvent) => {
    e.preventDefault()
    if (!adicionando || ocupado) return
    const texto = nome.trim()
    if (!texto) return
    onErro(null)
    setOcupado(true)
    try {
      if (adicionando.tipo === 'folder') await criarPasta(campanhaId, texto, adicionando.pai)
      else await criarDocumento(campanhaId, texto, adicionando.pai)
      abrirPasta(adicionando.pai)
      cancelarAdicao()
    } catch (erro) {
      onErro(mensagemDoErro(erro))
    } finally {
      setOcupado(false)
      void recarregar()
    }
  }

  const aoEscolherArquivo = async (e: ChangeEvent<HTMLInputElement>) => {
    const escolhido = e.target.files?.[0]
    e.target.value = ''
    if (!escolhido || importando) return
    const pai = pastaDoArquivo.current
    onErro(null)
    cancelarAdicao()
    setImportando({ pai, nome: escolhido.name })
    try {
      const { importarDocumento } = await import('@/features/documentos/arquivos/importar')
      const { id, titulo, imagensPerdidas } = await importarDocumento(campanhaId, pai, escolhido)
      abrirPasta(pai)
      if (imagensPerdidas > 0)
        avisar(
          `“${titulo}” foi importado, mas ${imagensPerdidas === 1 ? '1 imagem ficou' : `${imagensPerdidas} imagens ficaram`} de fora.`,
          'erro',
        )
      else avisar(`“${titulo}” foi importado.`)
      if (abrirNaJanela) abrirNaJanela(id)
      else await navigate(`/campanhas/${campanhaId}/documentos/${id}`)
    } catch (erro) {
      onErro(
        erro instanceof Error && erro.name === 'ArquivoRecusado'
          ? erro.message
          : mensagemDoErro(erro),
      )
    } finally {
      setImportando(null)
      void recarregar()
    }
  }

  const renomear = async (e: FormEvent) => {
    e.preventDefault()
    if (!renomeando || ocupado) return
    const texto = renomeando.nome.trim()
    if (!texto) return
    onErro(null)
    setOcupado(true)
    try {
      await renomearPasta(renomeando.id, texto)
      setRenomeando(null)
    } catch (erro) {
      onErro(mensagemDoErro(erro))
    } finally {
      setOcupado(false)
      void recarregar()
    }
  }

  const mover = async (destino: string | null, antes: ItemMovido | null) => {
    const movido = item.current
    item.current = null
    setArrastando(null)
    setAlvo(null)
    if (!movido || movido.id === destino || movido.id === antes?.id) return
    onErro(null)
    try {
      await moverItem(campanhaId, movido, destino, antes)
      abrirPasta(destino)
    } catch (erro) {
      // Ex.: 400 "Aqui não cabe mais um nível de pastas".
      onErro(mensagemDoErro(erro))
    } finally {
      void recarregar()
    }
  }

  const comecarArrasto = (e: DragEvent, movido: ItemMovido) => {
    item.current = movido
    e.dataTransfer.effectAllowed = 'move'
    try {
      e.dataTransfer.setData('text/plain', movido.id)
    } catch {
      // alguns navegadores recusam; o arrasto segue pelo `item`
    }
    // O estado muda depois do início do arrasto, para a imagem do arrasto sair inteira.
    setTimeout(() => setArrastando(movido.id), 0)
  }

  const terminarArrasto = () => {
    item.current = null
    setArrastando(null)
    setAlvo(null)
  }

  /** Aceita soltar aqui (o `alvoId` marca onde vai cair). */
  const sobre = (e: DragEvent, alvoId: string, proprioId?: string) => {
    if (!item.current || item.current.id === proprioId) return
    e.preventDefault()
    e.stopPropagation()
    if (alvo !== alvoId) setAlvo(alvoId)
  }

  const linhaAdicionar = (pai: string | null, nivel: number) => {
    const aqui = adicionando?.pai === pai ? adicionando : null
    const podePasta = nivel < NIVEL_MAXIMO_DE_PASTA
    if (importando?.pai === pai) {
      return (
        <div className="dc-escolhe" role="status">
          <LoaderCircle
            aria-hidden="true"
            size={18}
            strokeWidth={1.8}
            className="animate-spin text-vinho"
          />
          <span className="min-w-0 flex-1 wrap-anywhere">Importando “{importando.nome}”…</span>
        </div>
      )
    }
    if (!aqui) {
      return (
        <button
          type="button"
          className="dc-linha dc-maisl"
          onClick={() => {
            setNome('')
            setAdicionando({ pai, etapa: 'escolher', tipo: 'document' })
          }}
        >
          <span className="dc-mais-mini">
            <Plus aria-hidden="true" size={14} strokeWidth={2} />
          </span>
          <span className="dc-nome">Adicionar</span>
        </button>
      )
    }
    if (aqui.etapa === 'escolher') {
      return (
        <div className="dc-escolhe">
          <span className="dc-mais-mini aberta">
            <Plus aria-hidden="true" size={14} strokeWidth={2} />
          </span>
          {podePasta && (
            <button
              type="button"
              className="dc-chip"
              onClick={() => setAdicionando({ pai, etapa: 'nomear', tipo: 'folder' })}
            >
              <FolderPlus aria-hidden="true" size={16} strokeWidth={1.7} /> Pasta
            </button>
          )}
          <button
            type="button"
            className="dc-chip"
            onClick={() => setAdicionando({ pai, etapa: 'nomear', tipo: 'document' })}
          >
            <FilePlus aria-hidden="true" size={16} strokeWidth={1.7} /> Documento
          </button>
          <button
            type="button"
            className="dc-chip"
            disabled={!!importando}
            title="Word (.docx) ou Markdown (.md)"
            onClick={() => {
              pastaDoArquivo.current = pai
              arquivo.current?.click()
            }}
          >
            <FileUp aria-hidden="true" size={16} strokeWidth={1.7} /> Importar arquivo
          </button>
          <button type="button" className="dc-x" aria-label="Cancelar" onClick={cancelarAdicao}>
            <X aria-hidden="true" size={16} strokeWidth={1.8} />
          </button>
        </div>
      )
    }
    const rotulo = aqui.tipo === 'folder' ? 'Nome da pasta' : 'Título do documento'
    return (
      <form className="dc-nova" onSubmit={(e) => void criar(e)}>
        <span className="flex text-muted-foreground">
          {aqui.tipo === 'folder' ? (
            <Folder aria-hidden="true" size={18} strokeWidth={1.6} />
          ) : (
            <FileText aria-hidden="true" size={18} strokeWidth={1.6} />
          )}
        </span>
        <Entrada
          autoFocus
          autoComplete="off"
          aria-label={rotulo}
          placeholder={rotulo}
          maxLength={aqui.tipo === 'folder' ? NOME_DA_PASTA_MAXIMO : TITULO_DO_DOCUMENTO_MAXIMO}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && cancelarAdicao()}
          className="h-10 min-w-0 flex-auto"
        />
        <Button type="submit" size="linha" disabled={ocupado || !nome.trim()}>
          CRIAR
        </Button>
        <button type="button" className="dc-x" aria-label="Cancelar" onClick={cancelarAdicao}>
          <X aria-hidden="true" size={16} strokeWidth={1.8} />
        </button>
      </form>
    )
  }

  const nivel = (lista: NoDaArvore[], pai: string | null, profundidade: number) => (
    <>
      {lista.map((no) => {
        if (no.type === 'document') {
          return (
            <li key={no.id}>
              <div
                data-linha={no.id}
                className={cn(
                  'dc-arrasta dc-linha-com-acoes',
                  arrastando === no.id && 'arrastando',
                )}
                draggable={!buscando}
                onDragStart={(e) => comecarArrasto(e, { type: 'document', id: no.id })}
                onDragEnd={terminarArrasto}
                onDragOver={(e) => sobre(e, `antes:${no.id}`, no.id)}
                onDrop={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  void mover(pai, { type: 'document', id: no.id })
                }}
              >
                <LinhaDeDocumento
                  campanhaId={campanhaId}
                  doc={no}
                  diario={no.id === diarioId}
                  grip={!buscando}
                  className={cn(alvo === `antes:${no.id}` && 'alvo')}
                />
                <button
                  type="button"
                  className="dc-acao perigo"
                  aria-label={`Excluir o documento ${no.title}`}
                  aria-haspopup="dialog"
                  onClick={() =>
                    onExcluir({ tipo: 'document', id: no.id, nome: no.title, itens: 0 })
                  }
                >
                  <Trash2 aria-hidden="true" size={16} strokeWidth={1.7} />
                </button>
              </div>
            </li>
          )
        }
        const aberta = buscando || abertas.has(no.id)
        const editando = renomeando?.id === no.id
        return (
          <li key={no.id}>
            <div
              data-linha={no.id}
              className={cn('dc-arrasta dc-linha-com-acoes', arrastando === no.id && 'arrastando')}
              draggable={!buscando && !editando}
              onDragStart={(e) => comecarArrasto(e, { type: 'folder', id: no.id })}
              onDragEnd={terminarArrasto}
              onDragOver={(e) => sobre(e, `dentro:${no.id}`, no.id)}
              onDrop={(e) => {
                e.preventDefault()
                e.stopPropagation()
                void mover(no.id, null)
              }}
            >
              {editando ? (
                <form className="dc-nova flex-auto pl-3" onSubmit={(e) => void renomear(e)}>
                  <Folder aria-hidden="true" size={18} strokeWidth={1.6} className="text-vinho" />
                  <Entrada
                    autoFocus
                    autoComplete="off"
                    aria-label="Novo nome da pasta"
                    maxLength={NOME_DA_PASTA_MAXIMO}
                    value={renomeando.nome}
                    onChange={(e) => setRenomeando({ id: no.id, nome: e.target.value })}
                    onKeyDown={(e) => e.key === 'Escape' && setRenomeando(null)}
                    className="h-10 min-w-0 flex-auto"
                  />
                  <Button type="submit" size="linha" disabled={ocupado || !renomeando.nome.trim()}>
                    <Check aria-hidden="true" size={14} strokeWidth={2} /> SALVAR
                  </Button>
                  <button
                    type="button"
                    className="dc-x"
                    aria-label="Cancelar"
                    onClick={() => setRenomeando(null)}
                  >
                    <X aria-hidden="true" size={16} strokeWidth={1.8} />
                  </button>
                </form>
              ) : (
                <>
                  <button
                    type="button"
                    className={cn('dc-linha dc-pasta', alvo === `dentro:${no.id}` && 'alvo')}
                    onClick={() => alternar(no.id)}
                    aria-expanded={aberta}
                  >
                    <span className={cn('dc-chev', aberta && 'aberta')}>
                      <ChevronRight aria-hidden="true" size={18} strokeWidth={1.8} />
                    </span>
                    <span className="dc-ico">
                      <Folder aria-hidden="true" size={18} strokeWidth={1.6} />
                    </span>
                    <span className="dc-nome">{no.name}</span>
                    <span className="dc-meta">
                      {no.items.length} {no.items.length === 1 ? 'item' : 'itens'}
                    </span>
                    {!buscando && (
                      <span className="dc-grip" aria-hidden="true">
                        <GripVertical size={16} strokeWidth={1.6} />
                      </span>
                    )}
                  </button>
                  {!buscando && (
                    <>
                      <button
                        type="button"
                        className="dc-acao"
                        aria-label={`Renomear a pasta ${no.name}`}
                        onClick={() => setRenomeando({ id: no.id, nome: no.name })}
                      >
                        <Pencil aria-hidden="true" size={16} strokeWidth={1.7} />
                      </button>
                      <button
                        type="button"
                        className="dc-acao perigo"
                        aria-label={`Excluir a pasta ${no.name}`}
                        aria-haspopup="dialog"
                        onClick={() =>
                          onExcluir({
                            tipo: 'folder',
                            id: no.id,
                            nome: no.name,
                            itens: contarItens(no.items),
                          })
                        }
                      >
                        <Trash2 aria-hidden="true" size={16} strokeWidth={1.7} />
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
            <div className={cn('dc-sub', aberta && 'aberta')} inert={!aberta}>
              <div>
                <ul
                  className={cn('dc-lista dc-nivel', alvo === `nivel:${no.id}` && 'alvo')}
                  onDragOver={(e) => sobre(e, `nivel:${no.id}`)}
                  onDrop={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    void mover(no.id, null)
                  }}
                >
                  {nivel(no.items, no.id, profundidade + 1)}
                </ul>
              </div>
            </div>
          </li>
        )
      })}
      {!buscando && <li>{linhaAdicionar(pai, profundidade)}</li>}
    </>
  )

  return (
    <>
      <input
        ref={arquivo}
        type="file"
        accept={TIPOS_PARA_IMPORTAR}
        className="hidden"
        tabIndex={-1}
        aria-label="Arquivo para importar"
        onChange={(e) => void aoEscolherArquivo(e)}
      />
      <ul
        className={cn('dc-lista dc-raiz', alvo === 'raiz' && 'alvo')}
        onDragOver={(e) => sobre(e, 'raiz')}
        onDrop={(e) => {
          e.preventDefault()
          void mover(null, null)
        }}
      >
        {nivel(nos, null, 0)}
      </ul>
    </>
  )
}
