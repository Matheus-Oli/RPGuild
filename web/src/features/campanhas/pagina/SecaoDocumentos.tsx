import { useQueryClient } from '@tanstack/react-query'
import { ChevronRight, Info, Users } from 'lucide-react'
import { useRef, useState } from 'react'
import { picotar } from '@/components/reactbits/picotar'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import {
  chaveDosDocumentos,
  excluirDocumento,
  excluirPasta,
  useArvoreDeDocumentos,
  type ArvoreDeDocumentos as Arvore,
  type NoDaArvore,
  type NoDeDocumento,
} from '@/lib/api/documentos'
import { cn } from '@/lib/utils'
import { Abas, CampoDeBusca } from './Abas'
import { ArvoreDeDocumentos, LinhaDeDocumento } from './ArvoreDeDocumentos'
import { ModalConfirmar } from './ModalConfirmar'
import { type AlvoDaExclusao } from './regrasDeDocumentos'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'

type AbaDeDocumentos = 'meus' | 'outros'

const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const casa = (texto: string, termo: string) => semAcento(texto).includes(semAcento(termo))

/** A árvore só com o que bate com a busca; a pasta que bate pelo nome fica inteira. */
function filtrarArvore(nos: NoDaArvore[], termo: string): NoDaArvore[] {
  if (!termo) return nos
  return nos.flatMap((no): NoDaArvore[] => {
    if (no.type === 'document') return casa(no.title, termo) ? [no] : []
    if (casa(no.name, termo)) return [no]
    const itens = filtrarArvore(no.items, termo)
    return itens.length > 0 ? [{ ...no, items: itens }] : []
  })
}

function totalDeDocumentos(nos: NoDaArvore[]): number {
  return nos.reduce((n, no) => n + (no.type === 'document' ? 1 : totalDeDocumentos(no.items)), 0)
}

/** Os documentos dos outros, agrupados por dono (sem pastas). */
function DocumentosDosOutros({
  campanhaId,
  grupos,
  termo,
  diarioId,
}: {
  campanhaId: string
  grupos: Arvore['others']
  termo: string
  diarioId: string | null
}) {
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set())
  const alternar = (id: string) =>
    setAbertos((a) => {
      const nova = new Set(a)
      if (nova.has(id)) nova.delete(id)
      else nova.add(id)
      return nova
    })

  return (
    <div className="dc-arvore fx-lista">
      <ul className="dc-lista dc-raiz">
        {grupos.map(({ owner, documents }) => {
          const aberto = termo.length > 0 || abertos.has(owner.userId)
          return (
            <li key={owner.userId}>
              <button
                type="button"
                className="dc-linha dc-pasta"
                onClick={() => alternar(owner.userId)}
                aria-expanded={aberto}
              >
                <span className={cn('dc-chev', aberto && 'aberta')}>
                  <ChevronRight aria-hidden="true" size={18} strokeWidth={1.8} />
                </span>
                <span className="dc-ico">
                  <Users aria-hidden="true" size={18} strokeWidth={1.6} />
                </span>
                <span className="dc-nome">{owner.name}</span>
                <span className="dc-tag privado">{owner.role === 'gm' ? 'Mestre' : 'Jogador'}</span>
                <span className="dc-meta">
                  {documents.length} {documents.length === 1 ? 'item' : 'itens'}
                </span>
              </button>
              <div className={cn('dc-sub', aberto && 'aberta')} inert={!aberto}>
                <div>
                  <ul className="dc-lista dc-nivel">
                    {documents.map((d: NoDeDocumento) => (
                      <li key={d.id}>
                        <LinhaDeDocumento
                          campanhaId={campanhaId}
                          doc={d}
                          diario={d.id === diarioId}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

interface SecaoDocumentosProps {
  detalhe: DetalheDaCampanha
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
}

/** A seção Documentos da página da campanha. */
export function SecaoDocumentos({ detalhe, aberta, onAlternar }: SecaoDocumentosProps) {
  return (
    <Secao id="documentos" titulo="Documentos" aberta={aberta} onAlternar={onAlternar}>
      <ConteudoDosDocumentos detalhe={detalhe} />
    </Secao>
  )
}

/**
 * Documentos da campanha: a árvore própria (pastas, arrastar e soltar) e os documentos públicos
 * dos outros, mais os compartilhados com quem vê (o mestre vê também os privados dos jogadores). Vai na seção da página da campanha e
 * na janela de documentos da ficha.
 */
export function ConteudoDosDocumentos({ detalhe }: { detalhe: DetalheDaCampanha }) {
  const queryClient = useQueryClient()
  const mestre = detalhe.role === 'gm'
  const arvore = useArvoreDeDocumentos(detalhe.id)
  const [aba, setAba] = useState<AbaDeDocumentos>('meus')
  const [busca, setBusca] = useState('')
  const [aviso, setAviso] = useState<string | null>(null)
  const [excluindo, setExcluindo] = useState<AlvoDaExclusao | null>(null)
  const [excluirAberto, setExcluirAberto] = useState(false)

  const lista = useRef<HTMLDivElement>(null)
  /** A árvore de antes da exclusão, enquanto a linha é picada: o aviso ao vivo a tiraria da lista. */
  const [naTela, setNaTela] = useState<Arvore | null>(null)
  const dados = naTela ?? arvore.data

  const termo = busca.trim()
  const diarioId = detalhe.journal?.id ?? null
  const meus = dados?.mine ?? []
  const outros = dados?.others ?? []
  const nOutros = outros.reduce((n, g) => n + g.documents.length, 0)

  const meusVisiveis = filtrarArvore(meus, termo)
  const gruposVisiveis = outros
    .map((g) => ({
      ...g,
      documents:
        termo && !casa(g.owner.name, termo)
          ? g.documents.filter((d) => casa(d.title, termo))
          : g.documents,
    }))
    .filter((g) => g.documents.length > 0)

  const vazioDaBusca = termo
    ? aba === 'meus'
      ? meusVisiveis.length === 0
      : gruposVisiveis.length === 0
    : false

  const confirmarExclusao = async () => {
    if (!excluindo) return
    setNaTela(arvore.data ?? null)
    try {
      if (excluindo.tipo === 'folder') await excluirPasta(excluindo.id)
      else await excluirDocumento(excluindo.id)
    } catch (e) {
      setNaTela(null)
      throw e
    }
    void picarLinha(excluindo.id)
  }

  /** O item já foi excluído: a linha dele é picada assim que o modal some, e só então sai da lista. */
  const picarLinha = async (id: string) => {
    const linha = lista.current?.querySelector<HTMLElement>(`[data-linha="${id}"]`)
    if (linha) await picotar(linha)
    await queryClient.invalidateQueries({ queryKey: chaveDosDocumentos(detalhe.id) })
    setNaTela(null)
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Abas
          rotulo="Filtrar documentos"
          abas={[
            { id: 'meus', rotulo: 'Meus documentos', contagem: totalDeDocumentos(meus) },
            { id: 'outros', rotulo: 'Dos outros', contagem: nOutros },
          ]}
          atual={aba}
          onTrocar={(id) => {
            setAba(id)
            setAviso(null)
          }}
        />
        <CampoDeBusca
          id="dc-busca"
          rotulo="Filtrar documentos"
          placeholder="Filtrar por pasta ou documento"
          valor={busca}
          onMudar={setBusca}
        />
      </div>

      {arvore.isError && !arvore.data && (
        <p className="m-0 text-muted-foreground">
          Não foi possível carregar os documentos. Tente de novo.
        </p>
      )}

      {arvore.data && aba === 'meus' && (
        <>
          {!termo && (
            <span className="dc-dica flex items-center gap-2 text-[15px] text-muted-foreground">
              <Info aria-hidden="true" size={16} strokeWidth={1.7} className="flex-none" />
              Arraste pastas e documentos para organizar. Solte em uma pasta para mover para dentro
              dela.
            </span>
          )}
          <div ref={lista} className="dc-arvore fx-lista">
            <ArvoreDeDocumentos
              campanhaId={detalhe.id}
              nos={meusVisiveis}
              termo={termo}
              diarioId={diarioId}
              onErro={setAviso}
              onExcluir={(alvo) => {
                setExcluindo(alvo)
                setExcluirAberto(true)
              }}
            />
          </div>
        </>
      )}

      {arvore.data && aba === 'outros' && (
        <>
          {gruposVisiveis.length > 0 && (
            <DocumentosDosOutros
              campanhaId={detalhe.id}
              grupos={gruposVisiveis}
              termo={termo}
              diarioId={diarioId}
            />
          )}
          {!termo && nOutros === 0 && (
            <div className="cartao border-dashed px-5 py-8 text-center text-muted-foreground">
              <b className="text-tinta">Nenhum documento por aqui</b>
              <br />
              {mestre
                ? 'Os documentos dos jogadores aparecem aqui.'
                : 'Os documentos públicos dos outros, e os que compartilharem com você, aparecem aqui.'}
            </div>
          )}
        </>
      )}

      {aviso && (
        <div role="status" className="dc-aviso">
          {aviso}
        </div>
      )}
      {vazioDaBusca && (
        <div className="cartao border-dashed px-5 py-8 text-center text-muted-foreground">
          <b className="text-tinta">Nenhum documento encontrado</b>
          <br />
          Nada bate com “{termo}” nesta aba.
        </div>
      )}

      <ModalConfirmar
        aberto={excluirAberto}
        onFechar={() => setExcluirAberto(false)}
        titulo={excluindo?.tipo === 'folder' ? 'Excluir pasta' : 'Excluir documento'}
        rotulo={excluindo?.tipo === 'folder' ? 'EXCLUIR PASTA' : 'EXCLUIR DOCUMENTO'}
        texto={
          excluindo?.tipo === 'folder' ? (
            <>
              Excluir a pasta <b className="text-tinta">{excluindo.nome}</b>? Isso apaga tudo o que
              está dentro dela
              {excluindo.itens > 0
                ? ` (${excluindo.itens} ${excluindo.itens === 1 ? 'item' : 'itens'})`
                : ''}
              . Não dá para desfazer.
            </>
          ) : (
            <>
              Excluir o documento <b className="text-tinta">{excluindo?.nome}</b>? Não dá para
              desfazer.
            </>
          )
        }
        onConfirmar={confirmarExclusao}
      />
    </>
  )
}
