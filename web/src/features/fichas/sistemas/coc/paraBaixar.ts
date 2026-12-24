import {
  campo,
  juntar,
  lista,
  secao,
  subsecao,
  tabela,
  textoLivre,
} from '@/features/documentos/arquivos/montar'
import type { OpcoesDeRegras } from '@/lib/api/campanhas'
import type { No } from '@/features/documentos/arquivos/texto'
import {
  danoExtraDaArma,
  municaoAtual,
  periciaDoAtaque,
  textoDosCustos,
  usaMunicao,
} from './combate'
import { CAMPOS_DOS_ANTECEDENTES, CARACTERISTICAS, ESTADOS, PERICIAS, type DadosCoc } from './dados'
import {
  danoExtraECorpo,
  ehCriatura,
  epocaDa,
  financas,
  movimento,
  periciaNaEpoca,
  pmAtual,
  pmMaximo,
  pvAtual,
  pvMaximo,
  sanidadeAtual,
  sanidadeInicial,
  sanidadeMaxima,
  trio,
  valorDaOutraPericia,
  valorDaPericia,
} from './regras'
import {
  CAMPO_DOS_ANTECEDENTES,
  NOME_DA_CARACTERISTICA,
  NOME_DA_PERICIA,
  NOME_DO_ESTADO,
  nomeDaOutraPericia,
} from './textos'

const comPartes = (v: number) => Object.values(trio(v)) as number[]

/** A ficha de Call of Cthulhu como documento, para baixar. */
export function paraBaixar(d: DadosCoc, { regras }: { regras: OpcoesDeRegras }): No[] {
  const criatura = ehCriatura(d)
  const epoca = epocaDa(regras.era)
  const { danoExtra, corpo } = danoExtraECorpo(d)
  const caracteristicas = CARACTERISTICAS.filter((c) => !criatura || !d.creature.hidden.includes(c))
  const pericias = [
    ...PERICIAS.filter((p) => periciaNaEpoca(d, p.key, epoca))
      // A criatura só mostra as perícias que alguém anotou.
      .filter((p) => !criatura || d.skills[p.key]?.value != null)
      .map((p) => [NOME_DA_PERICIA[p.key], valorDaPericia(d, p.key)] as const),
    ...d.otherSkills.map(
      (o) => [nomeDaOutraPericia(o.group, o.name), valorDaOutraPericia(o)] as const,
    ),
  ].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
  const dinheiro = financas(valorDaPericia(d, 'creditRating'), epoca)

  return [
    ...(criatura
      ? [
          ...campo('Tipo', d.creature.type),
          ...campo('Ataques por rodada', d.creature.attacksPerRound),
          ...campo('Perda de Sanidade ao ver', d.creature.sanityLoss),
        ]
      : [
          ...campo('Ocupação', d.identity.occupation),
          ...campo('Idade', d.identity.age),
          ...campo('Gênero', d.identity.gender),
          ...campo('Residência', d.identity.residence),
          ...campo('Local de nascimento', d.identity.birthplace),
        ]),
    ...secao(
      'Características',
      tabela(
        ['Característica', 'Valor', 'Metade', 'Um quinto'],
        caracteristicas.map((c) => {
          const { sigla, nome } = NOME_DA_CARACTERISTICA[c]
          return [`${nome} (${sigla})`, ...comPartes(d.characteristics[c])]
        }),
      ),
    ),
    ...secao(
      'Saúde e combate',
      campo('Pontos de vida', `${pvAtual(d)} de ${pvMaximo(d)}`),
      campo('Pontos de magia', `${pmAtual(d)} de ${pmMaximo(d)}`),
      criatura
        ? []
        : campo(
            'Sanidade',
            `${sanidadeAtual(d)} (inicial ${sanidadeInicial(d)}, máxima ${sanidadeMaxima(d)})`,
          ),
      criatura ? [] : campo('Sorte', d.luck.current),
      campo('Movimento', criatura && d.creature.move ? d.creature.move : movimento(d).valor),
      campo('Dano extra', danoExtra),
      campo('Corpo', corpo),
      campo('Armadura', d.armor.points || d.armor.name ? juntar(d.armor.points, d.armor.name) : ''),
      campo(
        'Estado',
        ESTADOS.filter((e) => d.status[e])
          .map((e) => NOME_DO_ESTADO[e].nome)
          .join(', '),
      ),
      campo('Surtos e delírios', d.sanity.episodes),
    ),
    ...secao(
      'Perícias',
      tabela(
        ['Perícia', 'Valor', 'Metade', 'Um quinto'],
        pericias.map(([nome, valor]) => [nome, ...comPartes(valor)]),
      ),
    ),
    ...secao(
      'Armas',
      tabela(
        ['Arma', 'Perícia', 'Dano', 'Alcance', 'Ataques', 'Munição', 'Defeito'],
        d.weapons.map((a) => {
          const p = periciaDoAtaque(d, a)
          const extra = danoExtraDaArma(d, a)
          return [
            juntar(a.name, a.notes),
            `${p.nome} ${p.valor}`,
            extra && extra !== '0'
              ? `${a.damage}${/^[+-]/.test(extra) ? '' : '+'}${extra}`
              : a.damage,
            a.range,
            a.attacks,
            usaMunicao(a) ? `${municaoAtual(a)} de ${a.capacity}` : '',
            a.malfunction,
          ]
        }),
      ),
    ),
    ...secao(
      'Feitiços',
      ...d.spells.map((f) =>
        subsecao(
          f.name || 'Feitiço',
          campo('Custo', textoDosCustos(f)),
          campo('Tempo de conjuração', f.castingTime),
          textoLivre(f.summary),
          textoLivre(f.notes),
        ),
      ),
    ),
    ...secao(
      'Pertences e dinheiro',
      lista(d.possessions.map((p) => juntar(p.name, p.notes))),
      criatura
        ? []
        : [
            ...campo('Dinheiro', d.finances.cash || dinheiro.dinheiro),
            ...campo('Patrimônio', d.finances.assets || dinheiro.patrimonio),
            ...campo('Nível de gastos', d.finances.spendingLevel || dinheiro.gastos),
          ],
    ),
    ...secao(
      'Antecedentes',
      ...CAMPOS_DOS_ANTECEDENTES.map((c) =>
        subsecao(
          `${CAMPO_DOS_ANTECEDENTES[c]}${d.backstory.keyConnection === c ? ' (conexão-chave)' : ''}`,
          textoLivre(d.backstory[c]),
        ),
      ),
    ),
  ]
}
