import { ATRIBUTOS, PERICIAS } from '../dados'
import { comSinal, explicar } from '../motor'
import { decimal } from '../motor/numeros'
import { NOME_DA_PERICIA, NOME_DO_ATRIBUTO, NOME_DO_TAMANHO, nomeDoNivelDeMagia } from '../textos'
import { Bloco } from './componentes'
import { textoDasMoedas } from './montar'
import type { PropsDoPasso } from './passos'

/** A tela final: os números que o motor calculou da ficha montada, antes do "Criar". */
export function Resumo({ ficha, numeros, regs }: PropsDoPasso) {
  if (!numeros?.doCatalogo) return <p className="fx-pq">Calculando a ficha…</p>
  const n = numeros
  const id = ficha.identity
  const classe = id.classes[0]
  const proficientes = PERICIAS.filter((p) => n.pericias[p].treino !== 'none')
  const salvaguardas = ATRIBUTOS.filter((a) => n.salvaguardas[a].treino !== 'none')
  const itens = [...ficha.inventory.equipment, ...ficha.inventory.backpack]
  const { spells, spellbook } = ficha.spellcasting
  const conjura = !!regs.classe?.data.spellcasting || spells.length > 0

  return (
    <>
      <Bloco
        titulo={
          ficha.identity.alignment ? `Personagem · ${ficha.identity.alignment}` : 'Personagem'
        }
      >
        <p>
          <b>
            {regs.especie?.name}
            {regs.subespecie ? ` (${regs.subespecie.name})` : ''} · {classe?.name} 1 ·{' '}
            {regs.antecedente?.name}
          </b>
          <br />
          <span className="fx-pq">
            {NOME_DO_TAMANHO[n.tamanho.valor]} · deslocamento {decimal(n.deslocamento.walk.valor)} m
            · dado de vida {classe?.hitDie}
          </span>
        </p>
        <div className="cr-numeros">
          {[
            ['PV máximos', String(n.pvMaximo.valor), explicar('PV máximos', n.pvMaximo)],
            ['CA', String(n.ca.valor), explicar('CA', n.ca)],
            [
              'Iniciativa',
              comSinal(n.iniciativa.valor),
              explicar('Iniciativa', n.iniciativa, { sinal: true }),
            ],
            [
              'Proficiência',
              comSinal(n.proficiencia.valor),
              explicar('Proficiência', n.proficiencia, { sinal: true }),
            ],
            ...(conjura
              ? [
                  [
                    'CD de magia',
                    String(n.conjuracao.cd.valor),
                    explicar('CD de magia', n.conjuracao.cd),
                  ],
                  [
                    'Ataque de magia',
                    comSinal(n.conjuracao.ataque.valor),
                    explicar('Ataque de magia', n.conjuracao.ataque, { sinal: true }),
                  ],
                ]
              : []),
          ].map(([rotulo, valor, dica]) => (
            <div key={rotulo} className="cr-numero" title={dica}>
              <span className="lb">{rotulo}</span>
              <b>{valor}</b>
            </div>
          ))}
        </div>
        {n.avisos.map((a) => (
          <p key={a} className="cr-nota text-vinho">
            {a}
          </p>
        ))}
      </Bloco>

      <Bloco titulo="Atributos">
        <div className="cr-numeros">
          {ATRIBUTOS.map((a) => (
            <div
              key={a}
              className="cr-numero"
              title={explicar(NOME_DO_ATRIBUTO[a].nome, n.atributos[a].valor)}
            >
              <span className="lb">{NOME_DO_ATRIBUTO[a].sigla}</span>
              <b>{n.atributos[a].valor.valor}</b>
              <span className="fx-pq">{comSinal(n.atributos[a].mod)}</span>
            </div>
          ))}
        </div>
      </Bloco>

      <Bloco titulo="Proficiências">
        <dl className="cr-fatos">
          <div>
            <dt>Salvaguardas</dt>
            <dd>
              {salvaguardas
                .map(
                  (a) => `${NOME_DO_ATRIBUTO[a].nome} ${comSinal(n.salvaguardas[a].bonus.valor)}`,
                )
                .join(', ')}
            </dd>
          </div>
          <div>
            <dt>Perícias</dt>
            <dd>
              {proficientes
                .map(
                  (p) =>
                    `${NOME_DA_PERICIA[p]}${n.pericias[p].treino === 'expert' ? ' (especialista)' : ''} ${comSinal(n.pericias[p].bonus.valor)}`,
                )
                .join(', ')}
            </dd>
          </div>
          {(
            [
              ['Armaduras', n.proficiencias.armor],
              ['Armas', n.proficiencias.weapon],
              ['Ferramentas', n.proficiencias.tool],
            ] as const
          ).map(([rotulo, lista]) => (
            <div key={rotulo}>
              <dt>{rotulo}</dt>
              <dd>{lista.map((x) => x.nome).join(', ') || '—'}</dd>
            </div>
          ))}
          <div>
            <dt>Idiomas</dt>
            <dd>
              {[
                ...new Set([
                  ...ficha.extraProficiencies
                    .filter((x) => x.type === 'language')
                    .map((x) => x.name),
                  ...n.proficiencias.language.map((x) => x.nome),
                ]),
              ].join(', ')}
            </dd>
          </div>
          <div>
            <dt>Talentos</dt>
            <dd>
              {ficha.feats
                .map((f) => regs.talentos.get(f.ref.slug)?.name ?? f.ref.slug)
                .join(', ') || '—'}
            </dd>
          </div>
        </dl>
      </Bloco>

      <Bloco titulo="Equipamento">
        <p>
          {itens
            .map(
              (i) => `${i.qty > 1 ? `${i.qty} ` : ''}${i.name}${i.equipped ? ' (equipado)' : ''}`,
            )
            .join(', ') || 'Nenhum item.'}
        </p>
        <p className="fx-pq">Moedas: {textoDasMoedas(ficha.coins)}</p>
      </Bloco>

      {(spells.length > 0 || spellbook.length > 0) && (
        <Bloco titulo="Magias">
          <dl className="cr-fatos">
            {[0, 1].map((nivel) => {
              const doNivel = spells.filter((s) => s.level === nivel)
              return doNivel.length ? (
                <div key={nivel}>
                  <dt>{nivel === 0 ? 'Truques' : `Preparadas (${nomeDoNivelDeMagia(nivel)})`}</dt>
                  <dd>{doNivel.map((s) => s.name).join(', ')}</dd>
                </div>
              ) : null
            })}
            {spellbook.length > 0 && (
              <div>
                <dt>Grimório</dt>
                <dd>
                  {spellbook.map((r) => regs.obter('spell', r.slug)?.name ?? r.slug).join(', ')}
                </dd>
              </div>
            )}
          </dl>
        </Bloco>
      )}
    </>
  )
}
