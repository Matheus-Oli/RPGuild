import { ExternalLink, FileText, Globe, ImagePlus, ScrollText, X } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import { AreaDeTexto, Campo, Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { FecharModal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { useArvoreDeDocumentos } from '@/lib/api/documentos'
import { useFichas } from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  NOTA_MAXIMA,
  type ComentarioDoMapaMental,
  type NoDoMapaMental,
} from '@/lib/api/mapasMentais'
import { isApiError } from '@/lib/api/problem'
import { subirImagem } from '@/lib/api/uploads'
import { avisar } from '@/lib/avisos'
import { TIPOS_DE_IMAGEM } from '@/lib/recortarImagem'
import { problemaDaImagem } from '../documentos/regras'
import { Comentarios } from './Comentarios'
import type { EditorDoQuadro } from './EditorDoQuadro'
import {
  documentosDaArvore,
  lerLink,
  linkDaFicha,
  linkDoDocumento,
  linkServe,
  medirImagem,
  nomeDoLink,
} from './extras'

export type AbaDoItem = 'detalhes' | 'comentarios'

const PAUSA_PARA_GRAVAR_MS = 1500

interface PartesDoItem {
  editor: EditorDoQuadro
  no: NoDoMapaMental
  podeEditar: boolean
}

function Nota({ editor, no, podeEditar }: PartesDoItem) {
  const [rascunho, setRascunho] = useState<string | null>(null)
  const pendente = useRef<string | null>(null)
  const espera = useRef(0)
  const { id } = no

  const gravar = useCallback(() => {
    window.clearTimeout(espera.current)
    if (pendente.current === null) return
    editor.mudarItem(id, { note: pendente.current.trim() ? pendente.current : null })
    pendente.current = null
  }, [editor, id])
  // Trocar de item ou fechar o painel no meio do texto também grava.
  useEffect(() => gravar, [gravar])

  if (!podeEditar)
    return no.note ? <p className="mm-nota">{no.note}</p> : <p className="mm-nada">Sem nota.</p>
  return (
    <AreaDeTexto
      id="mm-nota"
      value={rascunho ?? no.note ?? ''}
      maxLength={NOTA_MAXIMA}
      placeholder="O que a mesa precisa saber sobre isto…"
      onChange={(e) => {
        const texto = e.target.value
        setRascunho(texto)
        pendente.current = texto
        window.clearTimeout(espera.current)
        espera.current = window.setTimeout(gravar, PAUSA_PARA_GRAVAR_MS)
      }}
      onBlur={() => {
        gravar()
        setRascunho(null)
      }}
    />
  )
}

function LinkDoItem({ editor, no, podeEditar, campanhaId }: PartesDoItem & { campanhaId: string }) {
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState<string>()
  const fichas = useFichas(campanhaId)
  const arvore = useArvoreDeDocumentos(campanhaId)
  const documentos = useMemo(() => documentosDaArvore(arvore.data), [arvore.data])
  const nomes = useMemo(
    () =>
      new Map([
        ...(fichas.data ?? []).map((f) => [linkDaFicha(campanhaId, f.id), f.name] as const),
        ...documentos.map((d) => [linkDoDocumento(campanhaId, d.id), d.title] as const),
      ]),
    [fichas.data, documentos, campanhaId],
  )

  const usar = (link: string | null) => {
    editor.mudarItem(no.id, { link })
    setTexto('')
    setErro(undefined)
  }
  const aplicar = (e: FormEvent) => {
    e.preventDefault()
    const link = lerLink(texto)
    if (link) usar(link)
    else setErro('Cole um endereço, como https://exemplo.com.')
  }

  if (no.link && linkServe(no.link)) {
    const Icone = no.link.includes('/fichas/')
      ? ScrollText
      : no.link.startsWith('/')
        ? FileText
        : Globe
    return (
      <div className="mm-link">
        <a href={no.link} target="_blank" rel="noopener noreferrer">
          <Icone aria-hidden="true" size={18} strokeWidth={1.8} />
          <span>{nomeDoLink(no.link, nomes)}</span>
          <ExternalLink aria-hidden="true" size={15} strokeWidth={1.8} />
        </a>
        {podeEditar && (
          <button
            type="button"
            className="mm-botao"
            title="Tirar o link"
            aria-label="Tirar o link"
            onClick={() => usar(null)}
          >
            <X aria-hidden="true" size={18} strokeWidth={1.8} />
          </button>
        )}
      </div>
    )
  }
  if (!podeEditar) return <p className="mm-nada">Sem link.</p>
  const opcoes = [
    ...(fichas.data ?? []).map((f) => ({
      valor: linkDaFicha(campanhaId, f.id),
      rotulo: f.name,
      grupo: 'Fichas',
    })),
    ...documentos.map((d) => ({
      valor: linkDoDocumento(campanhaId, d.id),
      rotulo: d.title,
      grupo: 'Documentos',
      detalhe: d.shared ? 'compartilhado' : d.visibility === 'private' ? 'privado' : undefined,
    })),
  ]
  return (
    <form className="grid gap-2" onSubmit={aplicar} noValidate>
      <div className="flex gap-2">
        <Entrada
          id="mm-link"
          type="url"
          inputMode="url"
          aria-label="Endereço do link"
          placeholder="Cole um endereço"
          autoComplete="off"
          value={texto}
          invalido={!!erro}
          onChange={(e) => {
            setTexto(e.target.value)
            setErro(undefined)
          }}
        />
        <Button type="submit" className="flex-none" disabled={!texto.trim()}>
          LIGAR
        </Button>
      </div>
      <p id="mm-link-msg" role="alert" className="m-0 text-vinho empty:hidden">
        {erro}
      </p>
      {opcoes.length > 0 && (
        <>
          <Escolha
            acao
            rotulo="Ficha ou documento"
            placeholder="Ou uma ficha ou documento…"
            valor=""
            opcoes={opcoes}
            aoMudar={usar}
          />
          <p className="mm-nada">Só abre para quem já pode ver a ficha ou o documento.</p>
        </>
      )}
    </form>
  )
}

function Imagem({ editor, no, podeEditar }: PartesDoItem) {
  const [enviando, setEnviando] = useState(false)
  const arquivo = useRef<HTMLInputElement>(null)

  const escolher = async (e: ChangeEvent<HTMLInputElement>) => {
    const escolhido = e.target.files?.[0]
    e.target.value = ''
    if (!escolhido) return
    const problema = problemaDaImagem(escolhido)
    if (problema) return avisar(problema, 'erro')
    setEnviando(true)
    try {
      const tamanho = await medirImagem(escolhido)
      const { publicUrl } = await subirImagem(escolhido, 'mindmap')
      editor.mudarItem(no.id, { image: { url: publicUrl, ...tamanho } })
    } catch (erro) {
      avisar(
        isApiError(erro)
          ? mensagemDoErro(erro)
          : 'Não foi possível enviar a imagem. Tente de novo.',
        'erro',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="grid justify-items-start gap-2">
      {no.image ? (
        <a href={no.image.url} target="_blank" rel="noopener noreferrer" title="Ver inteira">
          <img
            src={no.image.url}
            width={no.image.width}
            height={no.image.height}
            alt={`Imagem de ${no.text}`}
            className="mm-imagem"
          />
        </a>
      ) : (
        !podeEditar && <p className="mm-nada">Sem imagem.</p>
      )}
      {podeEditar && (
        <div className="flex flex-wrap gap-2">
          <input
            ref={arquivo}
            type="file"
            accept={TIPOS_DE_IMAGEM.join(',')}
            className="hidden"
            onChange={(e) => void escolher(e)}
          />
          <Button
            type="button"
            size="linha"
            disabled={enviando}
            onClick={() => arquivo.current?.click()}
          >
            <ImagePlus aria-hidden="true" size={16} strokeWidth={1.8} />
            {enviando ? 'ENVIANDO…' : no.image ? 'TROCAR IMAGEM' : 'COLOCAR IMAGEM'}
          </Button>
          {no.image && (
            <Button
              type="button"
              size="linha"
              variant="perigo"
              disabled={enviando}
              onClick={() => editor.mudarItem(no.id, { image: null })}
            >
              TIRAR
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

/** A nota, o link, a imagem e os comentários de um item: do lado do mapa, ou embaixo no celular. */
export function PainelDoItem({
  editor,
  no,
  aba,
  aoMudarAba,
  onFechar,
  podeEditar,
  mestre,
  campanhaId,
  mapaId,
  comentarios,
  aoCobrir,
}: PartesDoItem & {
  aba: AbaDoItem
  aoMudarAba: (aba: AbaDoItem) => void
  onFechar: () => void
  mestre: boolean
  campanhaId: string
  mapaId: string
  comentarios: ComentarioDoMapaMental[]
  /** O painel abriu ou trocou de item: tira o item de baixo dele. */
  aoCobrir: (id: string, painel: DOMRect) => void
}) {
  const painel = useRef<HTMLElement>(null)
  useEffect(() => {
    if (painel.current) aoCobrir(no.id, painel.current.getBoundingClientRect())
  }, [aoCobrir, no.id])

  const abas = [
    { id: 'detalhes', nome: 'Detalhes' },
    {
      id: 'comentarios',
      nome: `Comentários${comentarios.length ? ` (${comentarios.length})` : ''}`,
    },
  ] as const
  return (
    <aside
      ref={painel}
      className="mm-lateral"
      aria-label={no.text ? `Item ${no.text}` : 'Item'}
      onKeyDown={(e) => e.key === 'Escape' && onFechar()}
    >
      <div className="mm-lateral-topo">
        <div role="tablist" aria-label="Partes do item" className="esc-botoes">
          {abas.map((a) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              id={`mm-aba-${a.id}`}
              aria-controls="mm-aba-conteudo"
              aria-selected={aba === a.id}
              className="esc-botao"
              onClick={() => aoMudarAba(a.id)}
            >
              {a.nome}
            </button>
          ))}
        </div>
        <FecharModal onClick={onFechar} className="mm-fechar" />
      </div>
      <div
        role="tabpanel"
        id="mm-aba-conteudo"
        aria-labelledby={`mm-aba-${aba}`}
        className="mm-lateral-corpo"
      >
        {no.text && <p className="mm-lateral-item">{no.text}</p>}
        {aba === 'comentarios' ? (
          <Comentarios
            key={no.id}
            campanhaId={campanhaId}
            mapaId={mapaId}
            itemId={no.id}
            comentarios={comentarios}
            podeComentar={podeEditar}
            mestre={mestre}
          />
        ) : (
          <div key={no.id} className="grid gap-5">
            <Campo id="mm-nota" rotulo="Nota">
              <Nota editor={editor} no={no} podeEditar={podeEditar} />
            </Campo>
            <section>
              <h2 className="mm-rotulo">Link</h2>
              <LinkDoItem editor={editor} no={no} podeEditar={podeEditar} campanhaId={campanhaId} />
            </section>
            {/* O desenho e a moldura não têm onde mostrar uma imagem. */}
            {no.type !== 'drawing' && no.type !== 'frame' && (
              <section>
                <h2 className="mm-rotulo">Imagem</h2>
                <Imagem editor={editor} no={no} podeEditar={podeEditar} />
              </section>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
