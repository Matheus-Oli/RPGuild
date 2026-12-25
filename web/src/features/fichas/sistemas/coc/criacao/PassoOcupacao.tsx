import { useId, useState } from 'react'
import { AbasDoCard } from '../../../componentes/campos'
import { Bloco, Cartoes } from '../../dnd2024/criacao/componentes'
import type { GrupoDePericia } from '../dados'
import { idDaSugestao } from '../homebrew'
import { OCUPACOES, type Ocupacao, type OpcaoDePericia, type Vaga } from '../ocupacoes'
import { NOME_DA_CARACTERISTICA, NOME_DO_GRUPO, SUGESTOES_DE_PERICIA } from '../textos'
import {
  GRUPOS_COM_ESPECIALIZACAO,
  idCompleto,
  nomeDaOpcao,
  nomeDaPericia,
  OCUPACAO_LIVRE,
  ocupacaoDoEstado,
  opcaoAceita,
  partesDoId,
  periciasDaEpoca,
  pontosDaOcupacao,
  type IdDePericia,
} from './estado'
import type { PropsDoPasso } from './passos'
import { Escolha } from '@/components/comum/Escolha'

const ABAS = [
  { id: 'padrao', rotulo: 'Padrão' },
  { id: 'mestre', rotulo: 'Criadas pelo mestre' },
] as const
type Aba = (typeof ABAS)[number]['id']

const subtitulo = (o: Ocupacao) =>
  `${o.frase} Crédito ${o.credito.min}–${o.credito.max}.`.trimStart()

const ehAberta = (o: string) => o.endsWith(':')

/** Campo da especialização com as sugestões do livro do grupo. */
export function CampoDaEspecializacao({
  grupo,
  valor,
  aoMudar,
  rotulo,
}: {
  grupo: GrupoDePericia
  valor: string
  aoMudar: (nome: string) => void
  rotulo: string
}) {
  const lista = useId()
  const sugestoes = SUGESTOES_DE_PERICIA.filter((s) => s.grupo === grupo && s.nome)
  return (
    <>
      <input
        className="cr-sel"
        list={sugestoes.length ? lista : undefined}
        value={valor}
        maxLength={60}
        placeholder={grupo === 'language' ? 'Ex.: Latim' : 'Especialização'}
        aria-label={rotulo}
        onChange={(e) => aoMudar(e.target.value)}
      />
      {sugestoes.length > 0 && (
        <datalist id={lista}>
          {sugestoes.map((s) => (
            <option key={s.nome} value={s.nome} />
          ))}
        </datalist>
      )}
    </>
  )
}

/** A opção da lista que corresponde à perícia escolhida na vaga. */
function opcaoDaVaga(opcoes: OpcaoDePericia[], valor: IdDePericia | null) {
  if (!valor) return ''
  return (
    opcoes.find((o) => o === valor) ??
    opcoes.find((o) => ehAberta(o) && opcaoAceita(o, valor)) ??
    ''
  )
}

/** Uma vaga de perícia da ocupação: fixa (só texto) ou com escolha. */
function LinhaDaVaga({
  vaga,
  valor,
  epocaOpcoes,
  aoMudar,
  indice,
}: {
  vaga: Vaga
  valor: IdDePericia | null
  epocaOpcoes: OpcaoDePericia[]
  aoMudar: (v: IdDePericia | null) => void
  indice: number
}) {
  const opcoes = vaga.opcoes === 'qualquer' ? epocaOpcoes : vaga.opcoes
  const fixa = opcoes.length === 1
  const escolhida = fixa ? opcoes[0] : opcaoDaVaga(opcoes, valor)
  const aberta = escolhida && ehAberta(escolhida) ? partesDoId(escolhida).grupo : null
  return (
    <li className="cr-vaga">
      {fixa && !aberta ? (
        <span>{nomeDaOpcao(opcoes[0])}</span>
      ) : fixa ? (
        <span>{NOME_DO_GRUPO[aberta!]}</span>
      ) : (
        <Escolha
          rotulo={`Perícia ${indice + 1} da ocupação`}
          placeholder={vaga.opcoes === 'qualquer' ? 'Qualquer perícia…' : 'Escolha uma…'}
          valor={escolhida ?? ''}
          opcoes={opcoes.map((o) => ({ valor: o, rotulo: nomeDaOpcao(o) }))}
          aoMudar={(v) => aoMudar(v || null)}
        />
      )}
      {aberta && (
        <CampoDaEspecializacao
          grupo={aberta}
          valor={valor ? partesDoId(valor).nome : ''}
          rotulo={`Especialização de ${NOME_DO_GRUPO[aberta]}`}
          aoMudar={(nome) => aoMudar(`${aberta}:${nome}`)}
        />
      )}
    </li>
  )
}

/** O valor inicial de cada vaga: a perícia, quando ela é fixa e completa. */
const vagasIniciais = (vagas: Vaga[]) =>
  vagas.map((v) =>
    v.opcoes !== 'qualquer' && v.opcoes.length === 1 && idCompleto(v.opcoes[0])
      ? v.opcoes[0]
      : null,
  )

/**
 * Passo 3: a ocupação (os exemplos do livro na época da campanha) e as perícias dela, com as
 * escolhas "uma entre" e as especializações. Com o homebrew ligado são duas abas: as do livro e as
 * criadas pelo mestre. O mestre tem também a ocupação livre.
 */
export function PassoOcupacao({
  estado: e,
  mudar,
  epoca,
  mestre,
  finais,
  ocupacoesDaCampanha,
}: PropsDoPasso) {
  const [aba, setAba] = useState<Aba>(e.ocupacaoDaCampanha ? 'mestre' : 'padrao')
  const doMestre = aba === 'mestre' && ocupacoesDaCampanha !== null
  const lista = OCUPACOES.filter((o) => o.epoca === 'any' || epoca === 'modern')
  const o = ocupacaoDoEstado(e)
  const quaisquer: OpcaoDePericia[] = [
    ...periciasDaEpoca(epoca).filter((p) => p !== 'creditRating'),
    ...GRUPOS_COM_ESPECIALIZACAO.map((g) => `${g}:` as const),
    ...e.periciasDaCampanha.map(idDaSugestao),
  ]
  const opcoesQuaisquer = [...new Set(quaisquer)].sort((a, b) =>
    nomeDaOpcao(a).localeCompare(nomeDaOpcao(b), 'pt-BR'),
  )

  const escolher = (id: string) => {
    if (id === e.ocupacao) return
    const daCampanha = ocupacoesDaCampanha?.find((x) => x.ocupacao.id === id)?.ocupacao ?? null
    const nova = daCampanha ?? OCUPACOES.find((x) => x.id === id)
    mudar({
      ocupacao: id,
      ocupacaoDaCampanha: daCampanha,
      vagas: nova ? vagasIniciais(nova.vagas) : [],
      pontosDaOcupacao: {},
    })
  }

  const pontos = finais ? pontosDaOcupacao(o, finais) : null

  return (
    <>
      <Bloco titulo="Ocupação">
        {ocupacoesDaCampanha && (
          <AbasDoCard rotulo="De onde vem a ocupação" opcoes={ABAS} valor={aba} aoMudar={setAba} />
        )}
        {doMestre && ocupacoesDaCampanha.length === 0 && (
          <p className="fx-pq">
            {mestre
              ? 'Você ainda não criou nenhuma. Crie na página da campanha, em Homebrew.'
              : 'O mestre ainda não liberou nenhuma ocupação.'}
          </p>
        )}
        {doMestre ? (
          <Cartoes
            rotulo="Ocupação"
            valor={e.ocupacao}
            aoEscolher={escolher}
            itens={ocupacoesDaCampanha.map(({ ocupacao: x, escondida }) => ({
              id: x.id,
              titulo: x.nome,
              subtitulo: subtitulo(x),
              selo: escondida ? 'Escondida' : undefined,
            }))}
          />
        ) : (
          <Cartoes
            rotulo="Ocupação"
            valor={e.ocupacao}
            aoEscolher={escolher}
            itens={[
              ...(mestre
                ? [
                    {
                      id: OCUPACAO_LIVRE,
                      titulo: 'Ocupação livre',
                      subtitulo: 'Só para NPC: qualquer nome e pontos em qualquer perícia.',
                    },
                  ]
                : []),
              ...lista.map((x) => ({
                id: x.id,
                titulo: x.nome,
                subtitulo: subtitulo(x),
                selo: x.lovecraftiana ? 'Lovecraft' : x.epoca === 'modern' ? 'Moderna' : undefined,
              })),
            ]}
          />
        )}
      </Bloco>

      {e.ocupacao === OCUPACAO_LIVRE && (
        <Bloco titulo="Ocupação livre">
          <label className="ed-campo">
            <span className="lb">Nome da ocupação</span>
            <input
              value={e.nomeDaOcupacao}
              maxLength={60}
              placeholder="Ex.: Mordomo"
              onChange={(ev) => mudar({ nomeDaOcupacao: ev.target.value })}
            />
          </label>
          <p className="fx-pq">
            Os pontos de ocupação (EDU × 4{finais ? ` = ${finais.edu * 4}` : ''}) vão em qualquer
            perícia, sem faixa de Crédito.
          </p>
        </Bloco>
      )}

      {o && (
        <Bloco titulo={`Perícias de ${o.nome}`}>
          <p className="fx-pq">
            Nível de Crédito entre <b>{o.credito.min}</b> e <b>{o.credito.max}</b>. Pontos de
            perícia:{' '}
            {[
              ...Object.entries(o.pontos.fixas).map(
                ([c, m]) => `${NOME_DA_CARACTERISTICA[c as 'edu'].sigla} × ${m}`,
              ),
              ...(o.pontos.umaEntre
                ? [
                    `(${o.pontos.umaEntre.map((c) => NOME_DA_CARACTERISTICA[c].sigla).join(' ou ')}) × 2`,
                  ]
                : []),
            ].join(' + ')}
            {pontos && (
              <>
                {' '}
                = <b>{pontos.total}</b>
                {pontos.usa && ` (usando ${NOME_DA_CARACTERISTICA[pontos.usa].sigla}, a maior)`}
              </>
            )}
            .
          </p>
          <ol className="cr-vagas">
            {o.vagas.map((v, i) => (
              <LinhaDaVaga
                key={`${o.id}-${i}`}
                vaga={v}
                indice={i}
                valor={e.vagas[i] ?? null}
                epocaOpcoes={opcoesQuaisquer}
                aoMudar={(valor) => {
                  const vagas = [...e.vagas]
                  vagas[i] = valor
                  mudar({ vagas })
                }}
              />
            ))}
          </ol>
          {e.vagas.some((v, i) => v && e.vagas.indexOf(v) !== i) && (
            <p className="cr-nota text-vinho">Há perícias repetidas: troque uma delas.</p>
          )}
          <p className="fx-pq">
            Escolhidas:{' '}
            {e.vagas.filter(idCompleto).map(nomeDaPericia).join(', ') || 'nenhuma ainda'}.
          </p>
        </Bloco>
      )}
    </>
  )
}
