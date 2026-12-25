import type { RegistroDoConteudo } from '@/lib/api/conteudo'
import { NOME_DO_ATRIBUTO } from '../textos'
import { Bloco, CartoesComAbas, Detalhe, EscolhasDoPasso } from './componentes'
import type { PropsDoPasso } from './passos'

const nomes = (lista: { nome: string; origem: string }[], origem: string) =>
  lista
    .filter((x) => x.origem === origem)
    .map((x) => x.nome)
    .join(', ') || '—'

const cartaoDaClasse = (c: RegistroDoConteudo<'class'>) => ({
  id: c.slug,
  titulo: c.name,
  subtitulo: `${c.data.hitDie} · ${c.data.primaryAbilities
    .map((a) => NOME_DO_ATRIBUTO[a].sigla)
    .join(' ou ')}`,
  selo: c.origin === 'legacy' ? 'Legacy' : undefined,
})

/** Passo 1: a classe, com dado de vida, salvaguardas, proficiências, perícias e o nível 1. */
export function PassoClasse(p: PropsDoPasso) {
  const { estado, mudar, regs, numeros, listas } = p
  const classe = regs.classe

  return (
    <>
      <Bloco titulo="Escolha a classe">
        {!listas.classes ? (
          <p className="fx-pq">Carregando as classes…</p>
        ) : (
          <CartoesComAbas
            rotulo="Classe"
            nome="classe"
            mestre={p.mestre}
            valor={estado.classe}
            aoEscolher={(slug) =>
              mudar({ classe: slug, equipamentoDaClasse: 'A', sugestaoAplicada: null })
            }
            itens={listas.classes.map(cartaoDaClasse)}
            doMestre={p.doMestre?.class.map((c) => ({
              ...cartaoDaClasse(c),
              selo: p.doMestre?.escondidos.has(c.slug) ? 'Escondida' : undefined,
            }))}
          />
        )}
      </Bloco>

      {classe && (
        <>
          <Bloco titulo={classe.name}>
            <dl className="cr-fatos">
              <div>
                <dt>Dado de vida</dt>
                <dd>{classe.data.hitDie}</dd>
              </div>
              <div>
                <dt>Salvaguardas</dt>
                <dd>{classe.data.savingThrows.map((a) => NOME_DO_ATRIBUTO[a].nome).join(', ')}</dd>
              </div>
              {numeros?.doCatalogo && (
                <>
                  <div>
                    <dt>Armaduras</dt>
                    <dd>{nomes(numeros.proficiencias.armor, classe.name)}</dd>
                  </div>
                  <div>
                    <dt>Armas</dt>
                    <dd>{nomes(numeros.proficiencias.weapon, classe.name)}</dd>
                  </div>
                  <div>
                    <dt>Ferramentas</dt>
                    <dd>{nomes(numeros.proficiencias.tool, classe.name)}</dd>
                  </div>
                </>
              )}
            </dl>
            {classe.data.description && (
              <Detalhe titulo="Sobre a classe" texto={classe.data.description} />
            )}
          </Bloco>

          <Bloco titulo="Características do nível 1">
            {regs.caracteristicas.length === 0 ? (
              <p className="fx-pq">
                {classe.data.progression.find((l) => l.level === 1)?.features.length
                  ? 'Carregando…'
                  : 'Nenhuma característica neste nível.'}
              </p>
            ) : (
              regs.caracteristicas.map((f) => (
                <Detalhe
                  key={f.slug}
                  titulo={f.name}
                  resumo={f.data.summary}
                  texto={f.data.description}
                />
              ))
            )}
          </Bloco>

          <Bloco titulo="Escolhas da classe">
            <EscolhasDoPasso p={p} passo="classe" />
          </Bloco>
        </>
      )}
    </>
  )
}
