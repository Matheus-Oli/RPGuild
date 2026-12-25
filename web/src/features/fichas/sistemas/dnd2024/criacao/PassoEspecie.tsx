import type { Ref, RegistroDoConteudo } from '@/lib/api/conteudo'
import { Pilulas } from '../../../componentes/campos'
import { decimal } from '../motor/numeros'
import { TAMANHOS, type Tamanho } from '../dados'
import { NOME_DO_TAMANHO } from '../textos'
import {
  Bloco,
  Cartoes,
  CartoesComAbas,
  Contagem,
  Detalhe,
  EscolhasDoPasso,
  PilulasMultiplas,
} from './componentes'
import type { PropsDoPasso } from './passos'

const cartaoDaEspecie = (s: RegistroDoConteudo<'species'>) => ({
  id: `${s.origin}:${s.slug}`,
  titulo: s.name,
  subtitulo: `${s.data.sizeOptions
    .map((t) => NOME_DO_TAMANHO[t as Tamanho] ?? t)
    .join(' ou ')} · ${decimal(s.data.speedMeters)} m`,
  selo: s.origin === 'legacy' ? 'Legacy' : undefined,
})

/**
 * Passo 3: a espécie (tamanho, deslocamento, traços, subespécie/linhagem e escolha de tamanho) e
 * os idiomas: Comum + 2 da tabela de idiomas padrão. A Especialização do Ladino fica aqui, depois
 * de todas as perícias da origem.
 */
export function PassoEspecie(p: PropsDoPasso) {
  const { estado, mudar, regs, listas } = p
  const especie = regs.especie
  const tamanhos = (especie?.data.sizeOptions ?? []).filter((t): t is Tamanho =>
    (TAMANHOS as readonly string[]).includes(t),
  )
  // A tabela de idiomas padrão: os não raros com faixa no d12, menos o Comum (que todos têm).
  const padrao = (listas.idiomas ?? []).filter(
    (l) => l.slug !== 'comum' && !l.data.rare && (l.data as { roll?: unknown }).roll,
  )
  const escolhasDaOrigem = p.ativas.filter((a) => a.passo === 'especie')

  return (
    <>
      <Bloco titulo="Escolha a espécie">
        {!listas.especies ? (
          <p className="fx-pq">Carregando as espécies…</p>
        ) : (
          <CartoesComAbas
            rotulo="Espécie"
            nome="espécie"
            mestre={p.mestre}
            valor={estado.especie ? `${estado.especie.origin}:${estado.especie.slug}` : null}
            aoEscolher={(id) => {
              const [origin, slug] = id.split(':') as [Ref['origin'], string]
              mudar({ especie: { slug, origin }, subespecie: null, tamanho: null })
            }}
            itens={listas.especies.map(cartaoDaEspecie)}
            doMestre={p.doMestre?.species.map((s) => ({
              ...cartaoDaEspecie(s),
              selo: p.doMestre?.escondidos.has(s.slug) ? 'Escondida' : undefined,
            }))}
          />
        )}
        {especie?.origin === 'legacy' && (
          <p className="cr-nota">
            Conteúdo Legacy (SRD 5.1) jogado com as regras de 2024: o aumento de atributo da raça é
            ignorado; os aumentos vêm do antecedente.
          </p>
        )}
      </Bloco>

      {especie && (
        <>
          <Bloco titulo={especie.name}>
            <dl className="cr-fatos">
              <div>
                <dt>Tamanho</dt>
                <dd>
                  {tamanhos.length > 1 ? (
                    <Pilulas
                      rotulo="Tamanho"
                      valor={estado.tamanho ?? tamanhos[0]}
                      aoMudar={(tamanho) => mudar({ tamanho })}
                      opcoes={tamanhos.map((t) => ({ id: t, rotulo: NOME_DO_TAMANHO[t] }))}
                    />
                  ) : (
                    tamanhos.map((t) => NOME_DO_TAMANHO[t]).join(', ')
                  )}
                </dd>
              </div>
              <div>
                <dt>Deslocamento</dt>
                <dd>{decimal(especie.data.speedMeters)} m</dd>
              </div>
            </dl>
            {especie.data.traits.map((t) => (
              <Detalhe key={t.name} titulo={t.name} texto={t.description} />
            ))}
          </Bloco>

          {!!especie.data.subspecies?.length && (
            <Bloco titulo={especie.data.subspeciesLabel ?? 'Subespécie'}>
              {listas.subespecies.length === 0 ? (
                <p className="fx-pq">Carregando…</p>
              ) : (
                <>
                  <Cartoes
                    rotulo={especie.data.subspeciesLabel ?? 'Subespécie'}
                    valor={estado.subespecie}
                    aoEscolher={(subespecie) => mudar({ subespecie })}
                    itens={listas.subespecies.map((s) => ({ id: s.slug, titulo: s.name }))}
                  />
                  {regs.subespecie?.data.traits.map((t) => (
                    <Detalhe key={t.name} titulo={t.name} texto={t.description} />
                  ))}
                </>
              )}
            </Bloco>
          )}

          {escolhasDaOrigem.some((a) => a.escolha.kind !== 'subspecies') && (
            <Bloco titulo="Escolhas da origem">
              <EscolhasDoPasso p={p} passo="especie" />
            </Bloco>
          )}

          <Bloco titulo="Idiomas" extra={<Contagem feitas={estado.idiomas.length} total={2} />}>
            <p className="fx-pq">Você fala Comum e mais 2 idiomas da tabela de idiomas padrão.</p>
            {!listas.idiomas ? (
              <p className="fx-pq">Carregando…</p>
            ) : (
              <PilulasMultiplas
                rotulo="Idiomas"
                maximo={2}
                valores={estado.idiomas}
                aoMudar={(idiomas) => mudar({ idiomas })}
                opcoes={padrao.map((l) => ({ valor: l.slug, rotulo: l.name }))}
              />
            )}
          </Bloco>
        </>
      )}
    </>
  )
}
