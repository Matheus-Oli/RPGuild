import { calculos } from '../calculos'
import { Bloco } from '../criacao/componentes'
import type { DadosDnd2024 } from '../dados'
import { comSinal, explicar, type Numero, type Numeros } from '../motor'
import { NOME_DO_ATRIBUTO } from '../textos'
import { caracteristicasAte } from './escolhas'
import type { PropsDoPassoDoNivel } from './passos'

/** O último passo: antes e depois com os números do motor na ficha já com o nível novo. */

const classesDe = (d: DadosDnd2024) =>
  d.identity.classes.map((c) => `${c.name.trim() || 'Classe'} ${c.level}`).join(' / ')

const dadosDe = (d: DadosDnd2024) =>
  calculos
    .dadosDeVida(d)
    .map((x) => `${x.total}${x.dado}`)
    .join(' + ')

const espacosDe = (n: Numeros) =>
  n.espacos.magia.flatMap((q, i) => (q ? [`${q} de nível ${i + 1}`] : [])).join(', ') || '—'

const pactoDe = (n: Numeros) =>
  n.espacos.pacto ? `${n.espacos.pacto.quantidade} de nível ${n.espacos.pacto.nivel}` : '—'

function Linha({
  rotulo,
  antes,
  depois,
  dica,
}: {
  rotulo: string
  antes: string
  depois: string
  dica?: string
}) {
  return (
    <tr className={antes !== depois ? 'nv-mudou' : undefined} title={dica}>
      <th scope="row">{rotulo}</th>
      <td>{antes}</td>
      <td aria-hidden="true">→</td>
      <td>
        <b>{depois}</b>
      </td>
    </tr>
  )
}

export function ResumoDoNivel(p: PropsDoPassoDoNivel) {
  const { d, fichaDepois, antes: a, depois, regs, estado } = p
  if (!depois?.doCatalogo || !fichaDepois) return <p className="fx-pq">Calculando a ficha…</p>
  const b = depois
  const num = (n: Numero) => String(n.valor)
  const ganhas = caracteristicasAte(regs, regs.nivel).filter((x) => x.nivel === regs.nivel)
  const registro = fichaDepois.levelUps.at(-1)
  const talentos = fichaDepois.feats.filter((f) => registro?.featIds.includes(f.id))
  const aumentos = fichaDepois.abilityIncreases.filter((x) =>
    registro?.abilityIncreaseIds.includes(x.id),
  )
  const magias = fichaDepois.spellcasting.spells.filter((m) => registro?.spellIds.includes(m.id))
  const grimorio = registro?.spellbook ?? []
  const novasEscolhas = p.ativas
    .filter((x) => x.escolha.kind !== 'spell' && x.escolha.kind !== 'feat')
    .flatMap((x) => (estado.escolhas[x.chave]?.length ? [x.escolha.label] : []))
  const conjuracoes = b.conjuracao.porClasse.map((c) => {
    const antes = a.conjuracao.porClasse.find((x) => x.classe === c.classe)
    return { ...c, antes }
  })
  const recursos = b.recursos.map((r) => ({
    ...r,
    antes: a.recursos.find((x) => x.id === r.id)?.maximo,
  }))
  const conjura = b.espacos.magia.some((q) => q > 0) || a.espacos.magia.some((q) => q > 0)

  return (
    <>
      <Bloco titulo="Antes e depois">
        <table className="nv-tabela">
          <tbody>
            <Linha rotulo="Nível total" antes={String(a.nivel)} depois={String(b.nivel)} />
            <Linha rotulo="Classes" antes={classesDe(d)} depois={classesDe(fichaDepois)} />
            {regs.subclasse && estado.subclasse && (
              <Linha rotulo="Subclasse" antes="—" depois={regs.subclasse.name} />
            )}
            <Linha
              rotulo="Proficiência"
              antes={comSinal(a.proficiencia.valor)}
              depois={comSinal(b.proficiencia.valor)}
            />
            <Linha
              rotulo="PV máximos"
              antes={num(a.pvMaximo)}
              depois={num(b.pvMaximo)}
              dica={explicar('PV máximos', b.pvMaximo)}
            />
            <Linha rotulo="Dados de vida" antes={dadosDe(d)} depois={dadosDe(fichaDepois)} />
            {(a.ataquesPorAcao > 1 || b.ataquesPorAcao > 1) && (
              <Linha
                rotulo="Ataques por ação"
                antes={String(a.ataquesPorAcao)}
                depois={String(b.ataquesPorAcao)}
              />
            )}
            {conjura && (
              <Linha
                rotulo="Espaços de magia"
                antes={espacosDe(a)}
                depois={espacosDe(b)}
                dica={b.espacos.origem}
              />
            )}
            {(a.espacos.pacto || b.espacos.pacto) && (
              <Linha rotulo="Espaços de Pacto" antes={pactoDe(a)} depois={pactoDe(b)} />
            )}
            {conjuracoes.map((c) => (
              <Linha
                key={c.classe}
                rotulo={`CD de magia (${c.nome}, ${NOME_DO_ATRIBUTO[c.atributo].sigla})`}
                antes={c.antes ? num(c.antes.cd) : '—'}
                depois={num(c.cd)}
                dica={explicar('CD de magia', c.cd)}
              />
            ))}
            {conjuracoes
              .filter((c) => c.preparadas > 0)
              .map((c) => (
                <Linha
                  key={`prep-${c.classe}`}
                  rotulo={`Magias preparadas (${c.nome})`}
                  antes={c.antes ? String(c.antes.preparadas) : '—'}
                  depois={String(c.preparadas)}
                />
              ))}
            {recursos
              .filter((r) => r.antes !== r.maximo)
              .map((r) => (
                <Linha
                  key={r.id}
                  rotulo={r.nome}
                  antes={r.antes === undefined ? '—' : String(r.antes)}
                  depois={String(r.maximo)}
                  dica={r.origem}
                />
              ))}
          </tbody>
        </table>
      </Bloco>

      <Bloco titulo="O que entra">
        <dl className="cr-fatos">
          <div>
            <dt>Características</dt>
            <dd>{ganhas.map((x) => x.caracteristica.name).join(', ') || '—'}</dd>
          </div>
          {novasEscolhas.length > 0 && (
            <div>
              <dt>Escolhas</dt>
              <dd>{novasEscolhas.join(', ')}</dd>
            </div>
          )}
          {talentos.length > 0 && (
            <div>
              <dt>Talentos</dt>
              <dd>
                {talentos.map((t) => regs.talentos.get(t.ref.slug)?.name ?? t.ref.slug).join(', ')}
              </dd>
            </div>
          )}
          {aumentos.length > 0 && (
            <div>
              <dt>Atributos</dt>
              <dd>
                {aumentos
                  .map((x) => `${NOME_DO_ATRIBUTO[x.ability].sigla} ${comSinal(x.amount)}`)
                  .join(', ')}
              </dd>
            </div>
          )}
          {magias.length > 0 && (
            <div>
              <dt>Magias</dt>
              <dd>{magias.map((m) => m.name).join(', ')}</dd>
            </div>
          )}
          {grimorio.length > 0 && (
            <div>
              <dt>Grimório</dt>
              <dd>
                {grimorio
                  .map((r) => regs.obter('spell', r.slug, r.origin)?.name ?? r.slug)
                  .join(', ')}
              </dd>
            </div>
          )}
        </dl>
      </Bloco>
    </>
  )
}
