import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Pilulas } from '@/features/fichas/componentes/campos'
import { nomeDoMotivo, RESULTADO } from '@/features/moderacao/textos'
import { sistemaETipo } from '@/features/oficina/filtros'
import {
  useContestacoes,
  useDenunciasAbertas,
  useResolvidas,
  type CriacaoDenunciada,
  type Decisao,
} from '@/lib/api/moderacao'
import { diaEHora } from '@/lib/datas'
import { LinhaQueAbre, Lista } from './Lista'
import { ModalDaDecisao } from './ModalDaDecisao'
import { ModalDaDenuncia } from './ModalDaDenuncia'

const PILULAS = ['abertas', 'contestacoes', 'resolvidas'] as const
type Pilula = (typeof PILULAS)[number]

const comTotal = (rotulo: string, n: number, mais?: boolean) =>
  n ? `${rotulo} (${n}${mais ? '+' : ''})` : rotulo

const deQuem = (c: CriacaoDenunciada | Decisao) =>
  `${sistemaETipo(c)} · ${c.author ? `de ${c.author.name} (@${c.author.nick})` : 'conta excluída'}`

/** Os motivos das denúncias, sem repetir: "Spam ou propaganda, Outro". */
const motivosDe = (c: CriacaoDenunciada) =>
  [...new Set(c.reports.map((r) => nomeDoMotivo(r.reason)))].join(', ')

const situacaoDa = (d: Decisao) =>
  d.appeal?.accepted === true
    ? 'Contestação aceita'
    : d.appeal?.accepted === false
      ? `${RESULTADO[d.action]}, contestação recusada`
      : RESULTADO[d.action]

/** As denúncias da oficina: as abertas, as contestações dos autores e o que já foi resolvido. */
export function Denuncias() {
  const [parametros, setParametros] = useSearchParams()
  const pilula: Pilula = PILULAS.find((p) => p === parametros.get('ver')) ?? 'abertas'
  const [aberta, setAberta] = useState<CriacaoDenunciada | null>(null)
  const [decisao, setDecisao] = useState<Decisao | null>(null)
  const abertas = useDenunciasAbertas()
  const contestacoes = useContestacoes()
  const resolvidas = useResolvidas(pilula === 'resolvidas')

  const decisoes = pilula === 'contestacoes' ? contestacoes : resolvidas
  const lista = decisoes.data?.pages.flatMap((p) => p.items) ?? []

  return (
    <>
      <Pilulas
        rotulo="Quais denúncias"
        opcoes={[
          { id: 'abertas', rotulo: comTotal('Abertas', abertas.data?.length ?? 0) },
          {
            id: 'contestacoes',
            rotulo: comTotal(
              'Contestações',
              contestacoes.data?.pages.flatMap((p) => p.items).length ?? 0,
              contestacoes.hasNextPage,
            ),
          },
          { id: 'resolvidas', rotulo: 'Resolvidas' },
        ]}
        valor={pilula}
        aoMudar={(p) =>
          setParametros(
            { aba: 'denuncias', ...(p === 'abertas' ? {} : { ver: p }) },
            { replace: true },
          )
        }
      />
      {pilula === 'abertas' ? (
        <Lista
          consulta={abertas}
          vazia={abertas.data?.length ? null : 'Nenhuma denúncia para analisar.'}
        >
          {abertas.data?.map((c) => (
            <LinhaQueAbre
              key={c.id}
              nome={c.name}
              detalhe={`${deQuem(c)} · ${motivosDe(c)}`}
              lado={c.reports.length === 1 ? '1 denúncia' : `${c.reports.length} denúncias`}
              aoAbrir={() => setAberta(c)}
            />
          ))}
        </Lista>
      ) : (
        <Lista
          key={pilula}
          consulta={decisoes}
          vazia={
            lista.length
              ? null
              : pilula === 'contestacoes'
                ? 'Nenhuma contestação esperando resposta.'
                : 'Nada resolvido ainda.'
          }
        >
          {lista.map((d) => (
            <LinhaQueAbre
              key={d.id}
              nome={d.name}
              detalhe={`${deQuem(d)} · ${diaEHora(d.appeal?.createdAt ?? d.createdAt)}`}
              lado={situacaoDa(d)}
              aoAbrir={() => setDecisao(d)}
            />
          ))}
        </Lista>
      )}
      {aberta && <ModalDaDenuncia criacao={aberta} onFechar={() => setAberta(null)} />}
      {decisao && <ModalDaDecisao decisao={decisao} onFechar={() => setDecisao(null)} />}
    </>
  )
}
