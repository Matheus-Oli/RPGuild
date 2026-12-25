import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { useRegistroDoConteudo, type Ref } from '@/lib/api/conteudo'
import { cn } from '@/lib/utils'
import { SISTEMA } from '../criacao/catalogo'
import { DescricaoDoCatalogo } from './DescricaoDoCatalogo'

/**
 * O nome de um registro da ficha com `ref`: vem do catálogo (o gravado é a reserva) e abre a
 * descrição completa. Ref que não existe mais mostra o nome gravado com o aviso discreto.
 */
export function NomeDoCatalogo({
  refDoCatalogo,
  nome,
  naoEncontrado,
  className,
  children,
}: {
  refDoCatalogo: Ref
  nome: string
  naoEncontrado: boolean
  className?: string
  /** Algo depois do nome (selo, aviso). */
  children?: ReactNode
}) {
  const [aberto, setAberto] = useState(false)
  return (
    <span className={cn('ct-na-ficha', className)}>
      <button
        type="button"
        className="ct-nome"
        title="Ver a descrição"
        onClick={() => setAberto(true)}
      >
        {nome}
      </button>
      {refDoCatalogo.origin === 'legacy' && <span className="fx-tag ct-tag-legacy">Legacy</span>}
      {refDoCatalogo.origin === 'homebrew' && (
        <span className="fx-tag mestre" title="Criado pelo mestre">
          mestre
        </span>
      )}
      {naoEncontrado && (
        <span className="fx-pq ct-sumiu" title="A ficha mostra o nome gravado.">
          não encontrado no catálogo
        </span>
      )}
      {children}
      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        rotuloId="ct-reg-tit"
        className="ed-card iv-card"
      >
        {aberto && (
          <Detalhe refDoCatalogo={refDoCatalogo} nome={nome} onFechar={() => setAberto(false)} />
        )}
      </Modal>
    </span>
  )
}

function Detalhe({
  refDoCatalogo,
  nome,
  onFechar,
}: {
  refDoCatalogo: Ref
  nome: string
  onFechar: () => void
}) {
  const { data, isError, isPending } = useRegistroDoConteudo(SISTEMA, refDoCatalogo)
  return (
    <>
      <div className="ed-cab">
        <h2 id="ct-reg-tit">{data?.name ?? nome}</h2>
        <FecharModal onClick={onFechar} className="static" />
      </div>
      <div className="ed-corpo">
        {data?.data.summary && <p className="ct-resumo">{data.data.summary}</p>}
        {isError ? (
          <p className="iv-vazio">Não encontrado no catálogo.</p>
        ) : isPending ? (
          <p className="iv-vazio">Carregando…</p>
        ) : (
          <DescricaoDoCatalogo texto={data?.data.description} />
        )}
      </div>
      {refDoCatalogo.origin !== 'homebrew' && (
        <div className="ed-pe ct-pe">
          <p className="ct-creditos">
            Conteúdo do SRD 5.2.1 / SRD 5.1 (CC-BY 4.0).{' '}
            <Link to="/creditos" target="_blank" className="bj-link">
              Ver Créditos
            </Link>
            .
          </p>
        </div>
      )}
    </>
  )
}
