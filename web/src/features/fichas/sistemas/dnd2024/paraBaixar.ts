import {
  campo,
  juntar,
  lista,
  secao,
  subsecao,
  tabela,
  textoLivre,
} from '@/features/documentos/arquivos/montar'
import type { No } from '@/features/documentos/arquivos/texto'
import { dadosDeVida } from './calculos'
import { ATRIBUTOS, PERICIAS, type DadosDnd2024, type ItemDoInventario } from './dados'
import { ataqueNaFicha } from './homebrew'
import {
  atributoDaMagia,
  bonusDoAtaque,
  cargaDaFicha,
  comSinal,
  danoDoAtaque,
  lerRef,
  magiaNaFicha,
  nomeDoItem,
  numerosDaFicha,
  type Catalogo,
} from './motor'
import { decimal } from './motor/numeros'
import {
  ATRIBUTO_DA_PERICIA,
  CONDICAO,
  GRUPO_DE_DEFESA,
  GRUPO_DE_PROFICIENCIA,
  NIVEL_DE_PERICIA,
  NOME_DA_PERICIA,
  NOME_DO_ATRIBUTO,
  NOME_DO_SENTIDO,
  NOME_DO_TAMANHO,
  nomeDoNivelDeMagia,
  TIPO_DE_COMPANHEIRO,
} from './textos'

const NOME_DO_MOVIMENTO = {
  walk: 'a pé',
  swim: 'nadando',
  climb: 'escalando',
  fly: 'voando',
  burrow: 'escavando',
} as const

/** A ficha de D&D 2024 como documento, para baixar. */
export function paraBaixar(d: DadosDnd2024, { catalogo }: { catalogo: unknown }): No[] {
  const cat = catalogo as Catalogo | undefined
  const n = numerosDaFicha(d, cat)
  const { identity: id, manual } = d
  const nome = (ref: Parameters<typeof lerRef>[1], tipo: Parameters<typeof lerRef>[2]) =>
    lerRef(cat, ref, tipo).registro?.name

  const classes = id.classes
    .map((c) => {
      const classe = nome(c.ref, 'class') ?? c.name.trim()
      const subclasse = nome(c.subclassRef, 'subclass')
      return classe ? `${classe}${subclasse ? ` (${subclasse})` : ''} ${c.level}` : ''
    })
    .filter(Boolean)
    .join(' / ')

  const item = (i: ItemDoInventario) =>
    juntar(
      `${i.qty > 1 ? `${i.qty}× ` : ''}${nomeDoItem(i, cat) || 'Item'}`,
      i.equipped && 'equipado',
      i.attuned && 'sintonizado',
      i.notes,
    )

  const magias = d.spellcasting.spells
    .map((m) => magiaNaFicha(m, cat, n.nivel))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'pt-BR'))
  const espacos = n.espacos.magia.flatMap((max, i) => (max > 0 ? [`Nível ${i + 1}: ${max}`] : []))

  const proficiencias = (['armor', 'weapon', 'tool', 'language', 'other'] as const).map((tipo) => {
    const nomes = [
      ...(tipo === 'other' ? [] : n.proficiencias[tipo].map((p) => p.nome)),
      ...d.extraProficiencies.filter((p) => p.type === tipo).map((p) => p.name.trim()),
    ]
    return campo(GRUPO_DE_PROFICIENCIA[tipo].nome, [...new Set(nomes)].filter(Boolean).join(', '))
  })

  const defesas = (['resistance', 'immunity', 'vulnerability', 'advantage'] as const).map((tipo) =>
    campo(
      GRUPO_DE_DEFESA[tipo].nome,
      [...n.defesas, ...manual.defenses.map((x) => ({ type: x.type, texto: x.text }))]
        .filter((x) => x.type === tipo)
        .map((x) => x.texto.trim())
        .filter(Boolean)
        .join(', '),
    ),
  )

  const { coins } = d
  return [
    ...campo('Classe', classes),
    ...campo('Nível', n.nivel),
    ...campo(
      'Espécie',
      nome(id.subspeciesRef, 'subspecies') ?? nome(id.speciesRef, 'species') ?? id.speciesText,
    ),
    ...campo('Antecedente', nome(id.backgroundRef, 'background') ?? id.backgroundText),
    ...campo('Alinhamento', id.alignment),
    ...campo('XP', id.xp),
    ...secao(
      'Atributos',
      tabela(
        ['Atributo', 'Valor', 'Modificador', 'Salvaguarda'],
        ATRIBUTOS.map((a) => {
          const { bonus, treino } = n.salvaguardas[a]
          return [
            `${NOME_DO_ATRIBUTO[a].nome} (${NOME_DO_ATRIBUTO[a].sigla})`,
            n.atributos[a].valor.valor,
            comSinal(n.atributos[a].mod),
            `${comSinal(bonus.valor)}${treino === 'proficient' ? ' (proficiente)' : ''}`,
          ]
        }),
      ),
    ),
    ...secao(
      'Combate',
      campo(
        'Pontos de vida',
        `${d.hp.current} de ${n.pvMaximo.valor}${d.hp.temp ? `, mais ${d.hp.temp} temporários` : ''}`,
      ),
      campo('Classe de armadura', n.ca.valor),
      campo('Iniciativa', comSinal(n.iniciativa.valor)),
      campo('Bônus de proficiência', comSinal(n.proficiencia.valor)),
      campo(
        'Deslocamento',
        (Object.keys(NOME_DO_MOVIMENTO) as (keyof typeof NOME_DO_MOVIMENTO)[])
          .flatMap((m) => {
            const v = n.deslocamento[m]
            return v ? [`${decimal(v.valor)} m ${NOME_DO_MOVIMENTO[m]}`] : []
          })
          .join(', '),
      ),
      campo('Tamanho', NOME_DO_TAMANHO[n.tamanho.valor]),
      campo(
        'Dados de vida',
        dadosDeVida(d)
          .map((x) => `${x.total - x.usados} de ${x.total}${x.dado}`)
          .join(', '),
      ),
      campo('Condições', d.conditions.map((c) => CONDICAO[c].nome).join(', ')),
      campo('Exaustão', d.exhaustion || ''),
      campo('Inspiração heroica', d.inspiration && 'sim'),
      ...defesas,
    ),
    ...secao(
      'Perícias',
      tabela(
        ['Perícia', 'Atributo', 'Bônus', 'Treino'],
        [...PERICIAS]
          .sort((a, b) => NOME_DA_PERICIA[a].localeCompare(NOME_DA_PERICIA[b], 'pt-BR'))
          .map((p) => [
            NOME_DA_PERICIA[p],
            NOME_DO_ATRIBUTO[ATRIBUTO_DA_PERICIA[p]].sigla,
            comSinal(n.pericias[p].bonus.valor),
            n.pericias[p].treino === 'none' ? '' : NIVEL_DE_PERICIA[n.pericias[p].treino],
          ]),
      ),
      campo('Percepção passiva', n.passivas.perception.valor),
      campo('Investigação passiva', n.passivas.investigation.valor),
      campo('Intuição passiva', n.passivas.insight.valor),
      campo(
        'Sentidos',
        juntar(
          ...n.sentidos.map((s) => `${NOME_DO_SENTIDO[s.kind]} ${decimal(s.metros)} m`),
          manual.senses.darkvision && `Visão no escuro ${manual.senses.darkvision}`,
          manual.senses.other,
        ),
      ),
    ),
    ...secao('Proficiências e idiomas', ...proficiencias),
    ...secao(
      'Ataques',
      tabela(
        ['Ataque', 'Alcance', 'Acerto', 'Dano', 'Observações'],
        d.attacks.map((ataque) => {
          const a = ataqueNaFicha(ataque, n)
          const b = bonusDoAtaque(n, a)
          return [
            a.name,
            a.range,
            `${comSinal(a.toHit + b.bonus)}${b.dados}`,
            juntar(`${danoDoAtaque(n, a).formula} ${a.damageType}`),
            a.notes,
          ]
        }),
      ),
    ),
    ...secao(
      'Magias',
      magias.length || espacos.length || n.espacos.pacto
        ? [
            ...campo('Espaços de magia', espacos.join(', ')),
            ...campo(
              'Magia de pacto',
              n.espacos.pacto && `${n.espacos.pacto.quantidade} de nível ${n.espacos.pacto.nivel}`,
            ),
            ...tabela(
              ['Magia', 'Nível', 'CD', 'Ataque', 'Dano ou cura', 'Observações'],
              magias.map((m) => {
                const { cd, ataque } =
                  n.conjuracao.porAtributo[atributoDaMagia(m, d, cat, n.conjuracao.atributo)]
                return [
                  m.name,
                  nomeDoNivelDeMagia(m.level),
                  cd.valor,
                  comSinal(ataque.valor),
                  m.damage,
                  juntar(
                    m.level > 0 &&
                      (m.alwaysPrepared ? 'sempre preparada' : m.prepared && 'preparada'),
                    m.concentration && 'concentração',
                    m.notes,
                  ),
                ]
              }),
            ),
          ]
        : [],
    ),
    ...secao(
      'Recursos',
      lista(
        n.recursos.map(
          (r) =>
            `${r.nome}: ${Math.max(0, r.maximo - (d.resources[r.id]?.used ?? 0))} de ${r.maximo}`,
        ),
      ),
    ),
    ...secao(
      'Talentos e características',
      lista(d.feats.map((f) => nome(f.ref, 'feat') ?? f.ref.slug)),
      lista(
        d.features
          .filter((f) => f.ref || !f.text.trim())
          .map((f) => juntar(nome(f.ref, 'feature') ?? f.name, !f.ref && f.source)),
      ),
      ...d.features
        .filter((f) => !f.ref && f.text.trim())
        .map((f) => subsecao(juntar(f.name, f.source) || 'Característica', textoLivre(f.text))),
    ),
    ...secao(
      'Inventário',
      subsecao('Equipamento', lista(d.inventory.equipment.map(item))),
      subsecao('Mochila', lista(d.inventory.backpack.map(item))),
      campo('Carga', `${decimal(cargaDaFicha(d, cat))} de ${decimal(n.carga.capacidade.valor)} kg`),
      campo(
        'Moedas',
        juntar(
          coins.pp > 0 && `${coins.pp} PL`,
          `${coins.gp} PO`,
          coins.ep > 0 && `${coins.ep} PE`,
          `${coins.sp} PP`,
          `${coins.cp} PC`,
        ),
      ),
    ),
    ...secao(
      'Companheiros',
      ...d.companions.map((c) =>
        subsecao(
          c.name || TIPO_DE_COMPANHEIRO[c.type],
          campo('Tipo', TIPO_DE_COMPANHEIRO[c.type]),
          campo('PV', c.hp),
          campo('CA', c.ac),
          campo('Deslocamento', c.speed),
          textoLivre(c.notes),
        ),
      ),
    ),
    ...secao(
      'Personagem',
      subsecao('Aparência', textoLivre(d.personality.appearance)),
      subsecao('Personalidade', textoLivre(d.personality.personality)),
      subsecao('Aliados', textoLivre(d.personality.allies)),
      subsecao('Inimigos', textoLivre(d.personality.enemies)),
      subsecao('História', textoLivre(d.personality.history)),
    ),
  ]
}
