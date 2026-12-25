import { Plus, X } from 'lucide-react'
import { Campo, Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import {
  GRUPOS_COM_ESPECIALIZACAO,
  nomeDaOpcao,
} from '@/features/fichas/sistemas/coc/criacao/estado'
import {
  CARACTERISTICAS,
  PERICIAS,
  type Caracteristica,
} from '@/features/fichas/sistemas/coc/dados'
import { DA_CAMPANHA } from '@/features/fichas/homebrew'
import {
  idDaSugestao,
  sugestoesDaCampanha,
  type DadosDaOcupacao,
} from '@/features/fichas/sistemas/coc/homebrew'
import type { OpcaoDePericia } from '@/features/fichas/sistemas/coc/ocupacoes'
import { NOME_DA_CARACTERISTICA, SUGESTOES_DE_PERICIA } from '@/features/fichas/sistemas/coc/textos'
import type { Criacao } from '@/lib/api/homebrew'
import type { PropsDosCampos } from '../tipos'

const MAXIMO_DE_VAGAS = 12

export interface FormDaOcupacao {
  summary: string
  creditoMin: string
  creditoMax: string
  /** EDU × 2 mais uma destas × 2; com `soEdu`, EDU × 4. */
  soEdu: boolean
  umaEntre: Caracteristica[]
  vagas: OpcaoDePericia[][]
  /** As perícias da campanha já copiadas na ocupação (podem ter sido apagadas de lá). */
  copiadas: DadosDaOcupacao['skills']
}

/** As perícias que uma vaga aceita: as da campanha, as da ficha e as especializações. */
function opcoesDasVagas(criacoes: Criacao[]) {
  const ordenadas = (ids: OpcaoDePericia[], grupo: string) =>
    ids
      .map((id) => ({ valor: id as string, rotulo: nomeDaOpcao(id), grupo }))
      .sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt-BR'))
  return [
    ...ordenadas(sugestoesDaCampanha(criacoes).map(idDaSugestao), DA_CAMPANHA),
    ...ordenadas(
      PERICIAS.map((p) => p.key).filter((k) => k !== 'creditRating' && k !== 'cthulhuMythos'),
      'Da ficha',
    ),
    ...ordenadas(
      GRUPOS_COM_ESPECIALIZACAO.filter((g) => g !== 'uncommon').map((g) => `${g}:` as const),
      'Especialização à escolha do jogador',
    ),
    ...ordenadas(SUGESTOES_DE_PERICIA.filter((s) => s.nome).map(idDaSugestao), 'Especializações'),
  ]
}

const explicacao = (n: number) =>
  n === 0
    ? 'Qualquer perícia: o jogador escolhe.'
    : n === 1
      ? 'Fixa: todo mundo desta ocupação tem.'
      : 'O jogador escolhe uma destas.'

export function CamposDaOcupacao({
  id,
  f,
  mudar,
  erros,
  criacoes,
}: PropsDosCampos<FormDaOcupacao>) {
  const opcoes = opcoesDasVagas(criacoes)
  const mudarVaga = (i: number, vaga: OpcaoDePericia[]) =>
    mudar({ vagas: f.vagas.map((v, j) => (j === i ? vaga : v)) })
  return (
    <>
      <Campo id={`${id}-frase`} rotulo="Descrição">
        <Entrada
          id={`${id}-frase`}
          value={f.summary}
          maxLength={200}
          placeholder="Uma frase sobre a ocupação."
          onChange={(e) => mudar({ summary: e.target.value })}
        />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        {(['creditoMin', 'creditoMax'] as const).map((campo) => (
          <Campo
            key={campo}
            id={`${id}-${campo}`}
            rotulo={campo === 'creditoMin' ? 'Crédito mínimo' : 'Crédito máximo'}
            erro={erros[campo]}
          >
            <Entrada
              id={`${id}-${campo}`}
              inputMode="numeric"
              value={f[campo]}
              maxLength={2}
              invalido={!!erros[campo]}
              placeholder={campo === 'creditoMin' ? 'Ex.: 9' : 'Ex.: 30'}
              onChange={(e) => mudar({ [campo]: e.target.value })}
            />
          </Campo>
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <span className="font-semibold">Pontos de perícia</span>
        <Escolha
          rotulo="Pontos de perícia"
          valor={f.soEdu ? 'edu4' : 'edu2'}
          opcoes={[
            { valor: 'edu4', rotulo: 'EDU × 4' },
            { valor: 'edu2', rotulo: 'EDU × 2 + outra × 2' },
          ]}
          aoMudar={(v) => mudar({ soEdu: v === 'edu4' })}
        />
        {!f.soEdu && (
          <>
            <span className="text-[15px] leading-5 text-muted-foreground">
              Qual é a outra? Com mais de uma marcada, vale a maior do personagem.
            </span>
            <div className="bj-chips" role="group" aria-label="A outra característica">
              {CARACTERISTICAS.filter((c) => c !== 'edu').map((c) => (
                <button
                  key={c}
                  type="button"
                  className="bj-chip"
                  aria-pressed={f.umaEntre.includes(c)}
                  onClick={() =>
                    mudar({
                      umaEntre: f.umaEntre.includes(c)
                        ? f.umaEntre.filter((x) => x !== c)
                        : [...f.umaEntre, c],
                    })
                  }
                >
                  {NOME_DA_CARACTERISTICA[c].sigla}
                </button>
              ))}
            </div>
            {erros.umaEntre && (
              <span role="alert" className="text-[15px] leading-5 text-vinho">
                {erros.umaEntre}
              </span>
            )}
          </>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <span className="font-semibold">Perícias da ocupação ({f.vagas.length})</span>
        <span className="text-[15px] leading-5 text-muted-foreground">
          O Nível de Crédito já entra sozinho. As do livro costumam ter oito.
        </span>
        <ol className="hb-vagas">
          {f.vagas.map((vaga, i) => (
            <li key={i} className="hb-vaga">
              <span className="hb-vaga-topo">
                <span>
                  <b className="tabular-nums">{i + 1}.</b> {explicacao(vaga.length)}
                </span>
                <button
                  type="button"
                  className="fx-mais"
                  aria-label={`Tirar a perícia ${i + 1}`}
                  onClick={() => mudar({ vagas: f.vagas.filter((_, j) => j !== i) })}
                >
                  <X aria-hidden="true" size={16} strokeWidth={2} />
                </button>
              </span>
              {vaga.length > 0 && (
                <span className="bj-chips">
                  {vaga.map((o) => (
                    <button
                      key={o}
                      type="button"
                      className="bj-chip hb-opcao"
                      aria-label={`Tirar ${nomeDaOpcao(o)}`}
                      onClick={() =>
                        mudarVaga(
                          i,
                          vaga.filter((x) => x !== o),
                        )
                      }
                    >
                      {nomeDaOpcao(o)} <X aria-hidden="true" size={13} strokeWidth={2} />
                    </button>
                  ))}
                </span>
              )}
              <Escolha
                rotulo={`Perícia ${i + 1}`}
                acao
                compacta
                placeholder={vaga.length ? 'Adicionar outra opção…' : 'Escolher a perícia…'}
                valor=""
                opcoes={opcoes.filter((o) => !vaga.includes(o.valor as OpcaoDePericia))}
                aoMudar={(v) => mudarVaga(i, [...vaga, v as OpcaoDePericia])}
              />
            </li>
          ))}
        </ol>
        {erros.vagas && (
          <span role="alert" className="text-[15px] leading-5 text-vinho">
            {erros.vagas}
          </span>
        )}
        {f.vagas.length < MAXIMO_DE_VAGAS && (
          <button
            type="button"
            className="bj-link inline-flex items-center gap-1 self-start"
            onClick={() => mudar({ vagas: [...f.vagas, []] })}
          >
            <Plus aria-hidden="true" size={15} strokeWidth={2} /> Adicionar perícia
          </button>
        )}
      </div>
    </>
  )
}
