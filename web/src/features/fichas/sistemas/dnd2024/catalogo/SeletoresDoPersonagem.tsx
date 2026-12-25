import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  buscarRegistro,
  chaveDoRegistro,
  useListagemDoConteudo,
  useRegistroDoConteudo,
  type Ref,
  type RegistroDoConteudo,
  type TipoDoConteudo,
} from '@/lib/api/conteudo'
import type { Remendo } from '../../../remendo'
import { SISTEMA } from '../criacao/catalogo'
import { useCriadosPeloMestre } from '../criadosPeloMestre'
import { copiaDoProprio, subclasseServeNa } from '../homebrew'
import { pvFixoPorNivel, type DadosDnd2024 } from '../dados'
import { Escolha } from '@/components/comum/Escolha'

/**
 * Espécie, subespécie, antecedente, classe e subclasse do catálogo no "Editar personagem". Só
 * gravam as `ref` (aplicar perícias, equipamento e aumentos é com o assistente de criação).
 * Trocar classe, espécie ou antecedente de uma ficha com escolhas gravadas pede confirmação e
 * apaga só as `choices` do dono trocado (`<type>:<slug>:<id>`).
 */

const valorDaRef = (ref: Pick<Ref, 'origin' | 'slug'> | undefined) =>
  ref ? `${ref.origin}/${ref.slug}` : ''

function Seletor({
  rotulo,
  tipo,
  valor,
  aoEscolher,
  permitidos,
  desligado,
  doMestre = [],
}: {
  rotulo: string
  tipo: TipoDoConteudo
  valor: Ref | undefined
  aoEscolher: (ref: Ref | null, nome: string) => void
  /** Só esses slugs (as subclasses da classe, as subespécies da espécie). */
  permitidos?: string[]
  desligado?: boolean
  /** As criações do mestre que também podem ser escolhidas. */
  doMestre?: { slug: string; name: string }[]
}) {
  const lista = useListagemDoConteudo(SISTEMA, tipo)
  const itens = [
    ...(lista.data ?? []).filter((i) => !permitidos || permitidos.includes(i.slug)),
    ...doMestre.map(({ slug, name }) => ({ slug, name, origin: 'homebrew' as const })),
  ]
  return (
    <div className="ed-campo">
      <span className="lb">{rotulo}</span>
      <Escolha
        rotulo={rotulo}
        vazia={lista.data ? '— Fora do catálogo' : 'Carregando…'}
        valor={valorDaRef(valor)}
        desligada={desligado || !lista.data}
        opcoes={itens.map((i) => ({
          valor: valorDaRef(i),
          rotulo: i.name,
          detalhe:
            i.origin === 'legacy'
              ? '(Legacy)'
              : i.origin === 'homebrew'
                ? '(do mestre)'
                : undefined,
        }))}
        aoMudar={(v) => {
          const item = itens.find((i) => valorDaRef(i) === v)
          aoEscolher(
            item ? { type: tipo, slug: item.slug, origin: item.origin } : null,
            item?.name ?? '',
          )
        }}
      />
    </div>
  )
}

interface Pendente {
  donos: string
  remendo: Remendo<DadosDnd2024>
}

export function SeletoresDoPersonagem({
  campanhaId,
  dados,
  aoMudar,
}: {
  campanhaId: string
  dados: DadosDnd2024
  aoMudar: (remendo: Remendo<DadosDnd2024>) => void
}) {
  const queryClient = useQueryClient()
  const [pendente, setPendente] = useState<Pendente | null>(null)
  const id = dados.identity
  const [classe, ...outras] = id.classes
  const doCatalogo = <T extends TipoDoConteudo>(ref: Ref | undefined) =>
    (ref
      ? queryClient.getQueryData<RegistroDoConteudo<T> | null>(chaveDoRegistro(SISTEMA, ref))
      : null) ?? null
  const regClasse = useRegistroDoConteudo(SISTEMA, classe.ref ?? null).data as
    RegistroDoConteudo<'class'> | undefined
  const regEspecie = useRegistroDoConteudo(SISTEMA, id.speciesRef ?? null).data as
    RegistroDoConteudo<'species'> | undefined
  useRegistroDoConteudo(SISTEMA, id.backgroundRef ?? null)
  useRegistroDoConteudo(SISTEMA, id.subspeciesRef ?? null)

  const daCampanha = useCriadosPeloMestre(campanhaId)
  /** As da campanha e a que a ficha já usa (o mestre pode ter mudado ou apagado a dele). */
  const proprios = (tipo: 'species' | 'background' | 'class', atual: Ref | undefined) => {
    const lista: { slug: string; name: string }[] = daCampanha?.[tipo] ?? []
    const usada = dados.homebrew.find((r) => r.type === tipo && r.slug === atual?.slug)
    return usada && !lista.some((r) => r.slug === usada.slug) ? [...lista, usada] : lista
  }
  /** A escolhida leva a cópia dela para a ficha. */
  const copiaDe = (ref: Ref | null): Remendo<DadosDnd2024> => {
    const copia = ref?.origin === 'homebrew' && copiaDoProprio(ref.slug)
    return copia && !dados.homebrew.some((r) => r.slug === copia.slug)
      ? { homebrew: [...dados.homebrew, copia] }
      : {}
  }

  /**
   * Troca o dono: sem escolhas gravadas dele, troca na hora; com escolhas, pede confirmação e,
   * ao confirmar, apaga só as `choices` desses donos.
   */
  const trocar = (antigos: (Ref | undefined)[], remendo: Remendo<DadosDnd2024>) => {
    const donos = antigos.filter((r): r is Ref => !!r)
    const chaves = Object.keys(dados.choices).filter((k) =>
      donos.some((r) => k.startsWith(`${r.type}:${r.slug}:`)),
    )
    if (!chaves.length) {
      aoMudar(remendo)
      return
    }
    const comEscolhas = donos.filter((r) =>
      chaves.some((k) => k.startsWith(`${r.type}:${r.slug}:`)),
    )
    setPendente({
      donos: comEscolhas.map((r) => doCatalogo(r)?.name ?? r.slug).join(' e '),
      remendo: { ...remendo, choices: Object.fromEntries(chaves.map((k) => [k, null])) },
    })
  }

  const escolherClasse = async (ref: Ref | null, nome: string) => {
    // O dado de vida vem da classe: os PV por nível voltam ao valor fixo do dado novo.
    const nova = ref
      ? ((await queryClient.fetchQuery({
          queryKey: chaveDoRegistro(SISTEMA, ref),
          queryFn: ({ signal }) => buscarRegistro(SISTEMA, ref, signal),
          staleTime: Infinity,
        })) as RegistroDoConteudo<'class'>)
      : null
    const atual = {
      ...classe,
      ref: ref ?? undefined,
      subclassRef: undefined,
      ...(nova
        ? {
            name: nome,
            hitDie: nova.data.hitDie,
            hpByLevel: pvFixoPorNivel(nova.data.hitDie, classe.level),
          }
        : {}),
    }
    trocar([classe.ref], { identity: { classes: [atual, ...outras] }, ...copiaDe(ref) })
  }

  const subclasses = regClasse?.data.subclasses ?? []
  const subclassesDoMestre = regClasse
    ? (daCampanha?.subclass ?? []).filter((s) => subclasseServeNa(s, regClasse))
    : []
  const daFicha = dados.homebrew.find(
    (r) => r.type === 'subclass' && r.slug === classe.subclassRef?.slug,
  )
  const subclassesProprias =
    daFicha && !subclassesDoMestre.some((s) => s.slug === daFicha.slug)
      ? [...subclassesDoMestre, daFicha]
      : subclassesDoMestre
  const subespecies = regEspecie?.data.subspecies ?? []

  return (
    <div className="ct-personagem">
      <span className="lb">Do catálogo</span>
      <div className="ed-grade">
        <Seletor
          rotulo="Espécie"
          tipo="species"
          valor={id.speciesRef}
          doMestre={proprios('species', id.speciesRef)}
          desligado={!!pendente}
          aoEscolher={(ref) =>
            trocar([id.speciesRef, id.subspeciesRef], {
              identity: { speciesRef: ref, subspeciesRef: null },
              ...copiaDe(ref),
            })
          }
        />
        <Seletor
          rotulo={regEspecie?.data.subspeciesLabel ?? 'Subespécie'}
          tipo="subspecies"
          valor={id.subspeciesRef}
          permitidos={subespecies}
          desligado={!!pendente || !subespecies.length}
          aoEscolher={(ref) => aoMudar({ identity: { subspeciesRef: ref } })}
        />
        <Seletor
          rotulo="Antecedente"
          tipo="background"
          valor={id.backgroundRef}
          doMestre={proprios('background', id.backgroundRef)}
          desligado={!!pendente}
          aoEscolher={(ref) =>
            trocar([id.backgroundRef], { identity: { backgroundRef: ref }, ...copiaDe(ref) })
          }
        />
        <Seletor
          rotulo="Classe"
          tipo="class"
          valor={classe.ref}
          doMestre={proprios('class', classe.ref)}
          desligado={!!pendente}
          aoEscolher={(ref, nome) => void escolherClasse(ref, nome)}
        />
        <Seletor
          rotulo="Subclasse"
          tipo="subclass"
          valor={classe.subclassRef}
          permitidos={subclasses}
          doMestre={subclassesProprias}
          desligado={!!pendente || !(subclasses.length || subclassesProprias.length)}
          aoEscolher={(ref) =>
            aoMudar({
              ...copiaDe(ref),
              identity: { classes: [{ ...classe, subclassRef: ref ?? undefined }, ...outras] },
            })
          }
        />
      </div>
      {pendente ? (
        <div className="ct-confirmar" role="alert">
          <p>
            Isso apaga as escolhas de {pendente.donos} (perícias, ferramentas e opções). O resto da
            ficha não muda.
          </p>
          <div className="ca-form-pe">
            <button type="button" className="bj-link" onClick={() => setPendente(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className="bj-link"
              onClick={() => {
                aoMudar(pendente.remendo)
                setPendente(null)
              }}
            >
              <b>Trocar e apagar</b>
            </button>
          </div>
        </div>
      ) : (
        <small className="fx-pq">
          Só troca a referência: perícias, equipamento e aumentos não são aplicados aqui. Para tudo
          aplicado, use a criação passo a passo.
        </small>
      )}
    </div>
  )
}
