import { Bloco } from '../../dnd2024/criacao/componentes'
import { arcanoDoCatalogo } from '../arcanos'
import { classeDoCatalogo, skillDaClasse } from '../classes'
import { ATRIBUTOS } from '../dados'
import { heroicaDoCatalogo } from '../heroicas'
import { itemPorId } from '../motor'
import {
  defense,
  hpMaximo,
  initiative,
  ipMaximo,
  limiteDaCrisis,
  magicDefense,
  mpMaximo,
} from '../regras'
import { NOME_DO_ESPACO } from '../resumoDoItem'
import { NOME_DO_ATRIBUTO } from '../textos'
import { classicoDoId } from './classicos'
import { montarFicha } from './estado'
import type { PropsDoPasso } from './passos'

const comSinal = (n: number) => (n > 0 ? `+${n}` : String(n))

/** A tela final: os números que o motor calcula da ficha montada, antes do "Criar". */
export function Resumo({ estado: e }: PropsDoPasso) {
  const f = montarFicha(e)
  const t = f.traits
  const classico = classicoDoId(e.classico)
  const equipados = (['mainHand', 'offHand', 'armor', 'accessory'] as const).flatMap((k) => {
    const item = itemPorId(f, f.equipment[k])
    return item ? [`${NOME_DO_ESPACO[k]}: ${item.name}`] : []
  })
  const naMochila = f.inventory.items
    .filter((i) => !Object.values(f.equipment).includes(i.id))
    .map((i) => i.name)

  return (
    <>
      <Bloco titulo="Personagem">
        <p>
          <b>{t.identity || 'Sem Identity'}</b>
          {classico && <span className="fx-pq"> · a partir do {classico.nome}</span>}
          <br />
          <span className="fx-pq">
            {[
              `Nível ${f.level}`,
              t.theme && `Theme: ${t.theme}`,
              t.origin && `Origin: ${t.origin}`,
              t.pronouns,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </p>
        <div className="cr-numeros">
          {[
            ['HP', String(hpMaximo(f)), `Crisis com ${limiteDaCrisis(f)} ou menos`],
            ['MP', String(mpMaximo(f)), 'Nível + 5 × WLP, mais as classes'],
            ['IP', String(ipMaximo(f)), '6, mais as classes'],
            ['Defense', String(defense(f)), 'DEX ou a armadura marcial, mais escudo e Skills'],
            ['Magic Def.', String(magicDefense(f)), 'INS, mais armadura e escudo'],
            ['Initiative', comSinal(initiative(f)), 'Pela armadura e o escudo'],
            ['Fabula Points', String(f.fabulaPoints), '3 no começo'],
            ['Zenit', String(f.inventory.zenit), 'O que sobrou das compras + o dinheiro inicial'],
          ].map(([rotulo, valor, dica]) => (
            <div key={rotulo} className="cr-numero" title={dica}>
              <span className="lb">{rotulo}</span>
              <b>{valor}</b>
            </div>
          ))}
        </div>
      </Bloco>
      <Bloco titulo="Atributos">
        <div className="cr-numeros">
          {ATRIBUTOS.map((a) => (
            <div key={a} className="cr-numero" title={NOME_DO_ATRIBUTO[a].nome}>
              <span className="lb">{NOME_DO_ATRIBUTO[a].sigla}</span>
              <b>d{f.attributes[a]}</b>
            </div>
          ))}
        </div>
      </Bloco>
      <Bloco titulo="Classes">
        {f.classes.length === 0 && <p className="fx-pq">Sem classes.</p>}
        <ul className="cr-itens">
          {f.classes.map((c) => {
            const classe = classeDoCatalogo(c.catalog)
            return (
              <li key={c.id}>
                <b>
                  {c.name || 'Classe livre'} {c.level}
                </b>
                {c.skills.length > 0 && ': '}
                {c.skills
                  .map((s) => {
                    const nome = classe
                      ? (skillDaClasse(classe, s.catalog)?.nome ?? s.catalog)
                      : s.catalog
                    return s.level > 1 ? `${nome} (SL ${s.level})` : nome
                  })
                  .join(', ')}
              </li>
            )
          })}
          {f.heroicSkills.map((h) => (
            <li key={h.id}>
              Heroic Skill: <b>{heroicaDoCatalogo(h.catalog)?.nome ?? h.name}</b>
            </li>
          ))}
        </ul>
      </Bloco>
      {(f.spells.length > 0 || f.arcana.bound.length > 0) && (
        <Bloco titulo="Magia">
          {f.spells.length > 0 && (
            <p>Feitiços: {f.spells.map((s) => s.name || 'Feitiço livre').join(', ')}.</p>
          )}
          {f.arcana.bound.length > 0 && (
            <p>
              Arcanos:{' '}
              {f.arcana.bound
                .map((a) => arcanoDoCatalogo(a.catalog)?.nome ?? (a.name || 'Arcano do grupo'))
                .join(', ')}
              .
            </p>
          )}
        </Bloco>
      )}
      <Bloco titulo="Equipamento e Bonds">
        <p>{equipados.length ? equipados.join(' · ') : 'Nada equipado (Unarmed Strike).'}</p>
        {naMochila.length > 0 && <p className="fx-pq">Na mochila: {naMochila.join(', ')}.</p>}
        <p className="fx-pq">
          {f.bonds.length
            ? `Bonds: ${f.bonds.map((b) => b.name || 'sem nome').join(', ')}.`
            : 'Sem Bonds por enquanto.'}
        </p>
        {e.anotacoes.trim() && <p className="fx-pq">Anotações: {e.anotacoes.trim()}</p>}
      </Bloco>
    </>
  )
}
