import type { RegistroDoConteudo } from '@/lib/api/conteudo'
import { Pilulas } from '../../../componentes/campos'
import type { Atributo, Pericia } from '../dados'
import { NOME_DA_PERICIA, NOME_DO_ATRIBUTO } from '../textos'
import { Bloco, CartoesComAbas, Detalhe, EscolhasDoPasso } from './componentes'
import type { PropsDoPasso } from './passos'

const cartaoDoAntecedente = (b: RegistroDoConteudo<'background'>) => ({
  id: b.slug,
  titulo: b.name,
  subtitulo: (b.data.abilityOptions ?? []).map((a) => NOME_DO_ATRIBUTO[a].sigla).join(', '),
})

/**
 * Passo 2: o antecedente. Aumentos de atributo (+2/+1 ou +1/+1/+1 entre os 3 dele), o talento de
 * origem (vai para `feats`), as 2 perícias e a ferramenta.
 */
export function PassoAntecedente(p: PropsDoPasso) {
  const { estado, mudar, regs, numeros, listas } = p
  const bg = regs.antecedente
  const opcoes = (bg?.data.abilityOptions ?? []) as Atributo[]
  const talento = bg?.data.feat ? regs.talentos.get(bg.data.feat.slug) : undefined
  const atributos = opcoes.map((a) => ({ id: a, rotulo: NOME_DO_ATRIBUTO[a].nome }))

  return (
    <>
      <Bloco titulo="Escolha o antecedente">
        {!listas.antecedentes ? (
          <p className="fx-pq">Carregando os antecedentes…</p>
        ) : (
          <CartoesComAbas
            rotulo="Antecedente"
            nome="antecedente"
            masculino
            mestre={p.mestre}
            valor={estado.antecedente}
            aoEscolher={(slug) =>
              mudar({ antecedente: slug, mais2: null, mais1: null, equipamentoDoAntecedente: 'A' })
            }
            itens={listas.antecedentes.map(cartaoDoAntecedente)}
            doMestre={p.doMestre?.background.map((b) => ({
              ...cartaoDoAntecedente(b),
              selo: p.doMestre?.escondidos.has(b.slug) ? 'Escondido' : undefined,
            }))}
          />
        )}
      </Bloco>

      {bg && (
        <>
          <Bloco titulo="Aumentos de atributo">
            <p className="fx-pq">
              Entre {opcoes.map((a) => NOME_DO_ATRIBUTO[a].nome).join(', ')}: +2 num e +1 em outro,
              ou +1 nos três. Nenhum atributo passa de 20.
            </p>
            <Pilulas
              rotulo="Como aumentar"
              valor={estado.modoDosAumentos}
              aoMudar={(modoDosAumentos) => mudar({ modoDosAumentos })}
              opcoes={[
                { id: 'doisUm', rotulo: '+2 e +1' },
                { id: 'tresUns', rotulo: '+1, +1 e +1' },
              ]}
            />
            {estado.modoDosAumentos === 'doisUm' && (
              <div className="cr-aumentos">
                <div>
                  <span className="lb">+2 em</span>
                  <Pilulas
                    rotulo="+2 em"
                    valor={estado.mais2 ?? ('' as Atributo)}
                    aoMudar={(a) =>
                      mudar({ mais2: a, mais1: estado.mais1 === a ? null : estado.mais1 })
                    }
                    opcoes={atributos}
                  />
                </div>
                <div>
                  <span className="lb">+1 em</span>
                  <Pilulas
                    rotulo="+1 em"
                    valor={estado.mais1 ?? ('' as Atributo)}
                    aoMudar={(a) => mudar({ mais1: a })}
                    opcoes={atributos}
                    desativadas={estado.mais2 ? [estado.mais2] : []}
                  />
                </div>
              </div>
            )}
          </Bloco>

          <Bloco titulo="Talento de origem">
            {talento ? (
              <Detalhe
                titulo={talento.name}
                resumo={talento.data.summary}
                texto={talento.data.description}
              />
            ) : (
              <p className="fx-pq">Carregando…</p>
            )}
          </Bloco>

          <Bloco titulo="Proficiências">
            <dl className="cr-fatos">
              <div>
                <dt>Perícias</dt>
                <dd>
                  {(bg.data.grants?.skills ?? [])
                    .map((s) => NOME_DA_PERICIA[s as Pericia] ?? s)
                    .join(', ') || '—'}
                </dd>
              </div>
              <div>
                <dt>Ferramenta</dt>
                <dd>
                  {numeros?.doCatalogo
                    ? numeros.proficiencias.tool
                        .filter((t) => t.origem === bg.name)
                        .map((t) => t.nome)
                        .join(', ') || '—'
                    : '…'}
                </dd>
              </div>
            </dl>
            {bg.data.description && (
              <Detalhe titulo="Sobre o antecedente" texto={bg.data.description} />
            )}
          </Bloco>

          {p.ativas.some((a) => a.passo === 'antecedente') && (
            <Bloco titulo="Escolhas do antecedente e do talento">
              <EscolhasDoPasso p={p} passo="antecedente" />
            </Bloco>
          )}
        </>
      )}
    </>
  )
}
