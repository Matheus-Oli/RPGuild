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
import { textosDoArcano } from './arcanos'
import { aprendivelDoCatalogo } from './atlas/aprendidos'
import { efeitoZeroDoCatalogo, estopimDoCatalogo } from './atlas/zero'
import { classeDoCatalogo } from './classes'
import { afinidadesDaFicha, NOME_DA_AFINIDADE } from './conflito'
import { ATRIBUTOS, PARES_DE_EMOCAO, STATUS, type DadosFu } from './dados'
import { TIPOS_DE_DANO } from './equipamento'
import { numerosDoFeitico } from './feiticos'
import { armasNasMaos, equipadoNoEspaco, imuneAoStatus, itemPorId } from './motor'
import { dominada, skillsNaClasse } from './niveis'
import {
  calculoDaFicha,
  modeloDaFicha,
  NOME_DO_VILAO,
  ULTIMA_DO_VILAO,
  ultimaAtual,
} from './npc/ficha'
import { NOME_DA_ESPECIE, NOME_DO_POSTO } from './npc/modelo'
import { atividadeDoCatalogo } from './natural/acampamento'
import { sementeDoCatalogo } from './natural/magissementes'
import { progressoPedido } from './projetos'
import {
  atualDa,
  baseDoAtributo,
  dadoAtual,
  defense,
  forcaDoBond,
  initiative,
  limiteDaCrisis,
  magicDefense,
  maximoDa,
} from './regras'
import { linhaDaQuality, NOME_DO_ESPACO, resumoDoItem, sigla, sinal } from './resumoDoItem'
import { hoplosferaDoCatalogo } from './techno/hoplosferas'
import { nomeDaClasseDaMnemosfera } from './techno/tecnosferas'
import { INFO_DA_ESTRUTURA, moduloDoCatalogo } from './techno/veiculo'
import { numerosDoAtaque, parDoAtaque } from './testes'
import { deDano, NOME_DA_EMOCAO, NOME_DO_ATRIBUTO, NOME_DO_STATUS, nomeDoCodigo } from './textos'

/** "RA + 6 de fogo". */
const dano = (n: number, tipo: string) =>
  `RA${n ? ` ${n > 0 ? '+' : '−'} ${Math.abs(n)}` : ''} ${deDano(tipo)}`

const comSinal = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`)

const medida = (d: DadosFu, m: 'hp' | 'mp' | 'ip') => `${atualDa(d, m)} de ${maximoDa(d, m)}`

/** O que a ficha de personagem e a de NPC têm em comum. */
const atributosEDefesas = (d: DadosFu): No[] => [
  ...secao(
    'Atributos',
    tabela(
      ['Atributo', 'Dado base', 'Dado atual'],
      ATRIBUTOS.map((a) => [
        `${NOME_DO_ATRIBUTO[a].nome} (${sigla(a)})`,
        `d${baseDoAtributo(d, a)}`,
        `d${dadoAtual(d, a)}`,
      ]),
    ),
  ),
  ...secao(
    'Pontos e defesas',
    campo('PV', `${medida(d, 'hp')} (crise em ${limiteDaCrisis(d)})`),
    campo('PM', medida(d, 'mp')),
    d.kind === 'npc'
      ? []
      : [...campo('PI', medida(d, 'ip')), ...campo('Pontos de Fabula', d.fabulaPoints)],
    campo('Defesa', defense(d)),
    campo('Defesa Mágica', magicDefense(d)),
    campo('Iniciativa', comSinal(initiative(d))),
    campo(
      'Condições',
      STATUS.filter((s) => d.statuses[s] && !imuneAoStatus(d, s))
        .map((s) => NOME_DO_STATUS[s].nome)
        .join(', '),
    ),
    campo(
      'Imune a',
      STATUS.filter((s) => imuneAoStatus(d, s))
        .map((s) => NOME_DO_STATUS[s].nome)
        .join(', '),
    ),
    campo(
      'Afinidades',
      TIPOS_DE_DANO.flatMap((t) => {
        const a = afinidadesDaFicha(d)[t]
        return a ? [`${nomeDoCodigo(t)}: ${NOME_DA_AFINIDADE[a].toLowerCase()}`] : []
      }).join(', '),
    ),
  ),
]

function npc(d: DadosFu): No[] {
  const n = d.npc
  const calculo = calculoDaFicha(d)
  const modelo = modeloDaFicha(d)
  return [
    ...campo('Espécie', NOME_DA_ESPECIE[n.species]),
    ...campo('Patente', NOME_DO_POSTO[n.rank]),
    ...campo('Nível', d.level),
    ...campo('Vilão', n.villain.tier !== 'none' && NOME_DO_VILAO[n.villain.tier]),
    ...campo(
      'Pontos de Ultima',
      n.villain.tier !== 'none' && `${ultimaAtual(d)} de ${ULTIMA_DO_VILAO[n.villain.tier]}`,
    ),
    ...campo('Traços', n.traits.filter((t) => t.trim()).join(', ')),
    ...atributosEDefesas(d),
    ...secao(
      'Ataques',
      tabela(
        ['Ataque', 'Precisão', 'Dano', 'Alcance', 'Observações'],
        calculo.ataques.map((a) => [
          a.nome,
          a.precisao,
          dano(a.dano, a.tipo),
          a.distancia ? 'à distância' : 'corpo a corpo',
          a.notas,
        ]),
      ),
    ),
    ...secao(
      'Feitiços',
      tabela(
        ['Feitiço', 'PM', 'Alvo', 'Dano', 'Efeito'],
        modelo.spells.map((s) => [
          s.name,
          s.cost,
          s.target,
          s.damage !== null && dano(s.damage + calculo.bonusDeDano, s.type),
          s.effect,
        ]),
      ),
    ),
    ...secao('Regras especiais', ...modelo.specials.map((s) => campo(s.name || 'Regra', s.text))),
  ]
}

function classes(d: DadosFu): No[] {
  return secao(
    'Classes',
    ...d.classes.map((c) => {
      const classe = classeDoCatalogo(c.catalog)
      return [
        ...campo(
          classe?.nome ?? (c.name || 'Classe'),
          dominada(c) ? 'dominada' : `nível ${c.level}`,
        ),
        ...(classe
          ? lista(
              skillsNaClasse(classe, c)
                .filter((s) => s.sl > 0)
                .map((s) => (s.maximo > 1 ? `${s.nome} (NP ${s.sl} de ${s.maximo})` : s.nome)),
            )
          : []),
      ]
    }),
    subsecao('Poderes heroicos', lista(d.heroicSkills.map((h) => juntar(h.name, h.notes)))),
  )
}

function magia(d: DadosFu): No[] {
  return [
    ...secao(
      'Feitiços',
      tabela(
        ['Feitiço', 'Classe', 'PM', 'Alvo', 'Duração', 'Dano', 'Observações'],
        d.spells.map((s) => {
          const n = numerosDoFeitico(s)
          return [
            n.nome,
            n.classe,
            n.mpAte != null ? `${n.mp} a ${n.mpAte}` : `${n.mp}${n.porAlvo ? ' por alvo' : ''}`,
            n.alvo,
            n.duracao,
            n.dano && dano(n.dano.n, n.dano.tipo),
            juntar(n.ofensivo && 'ofensivo', s.notes),
          ]
        }),
      ),
    ),
    ...secao(
      'Arcanos',
      ...d.arcana.bound.map((a) => {
        const { nome, dominios } = textosDoArcano(a, d.level)
        return subsecao(
          nome,
          campo('Domínios', dominios),
          // O texto do livro não vai para o arquivo; o que o grupo escreveu, sim.
          a.catalog ? [] : [...campo('Fundir', a.merge), ...campo('Dispensar', a.dismiss)],
        )
      }),
    ),
  ]
}

/** O que vem dos Atlas e das regras opcionais: só aparece em quem usa. */
function extras(d: DadosFu): No[] {
  const zero = d.zeroPower
  const aprendidos = d.learned.map((x) => aprendivelDoCatalogo(x.kind, x.catalog)?.nome)
  const veiculo = d.vehicle.frame
  return secao(
    'Outros poderes',
    campo('Peculiaridade', d.quirk && juntar(d.quirk.name, d.quirk.notes)),
    campo(
      'Poder Zero',
      zero &&
        juntar(
          zero.name,
          estopimDoCatalogo(zero.trigger)?.nome,
          efeitoZeroDoCatalogo(zero.effect)?.nome,
          zero.notes,
        ),
    ),
    campo('Aprendidos', aprendidos.filter(Boolean).join(', ')),
    campo(
      'Magissementes',
      d.garden.known
        .map((id) => sementeDoCatalogo(id)?.nome)
        .filter(Boolean)
        .join(', '),
    ),
    campo(
      'Atividades de Acampamento',
      d.camp.chosen
        .map((id) => atividadeDoCatalogo(id)?.nome)
        .filter(Boolean)
        .join(', '),
    ),
    campo(
      'Mnemosferas',
      d.technospheres.mnemospheres
        .map((m) => m.name.trim() || nomeDaClasseDaMnemosfera(m))
        .join(', '),
    ),
    campo(
      'Hoplosferas',
      d.technospheres.hoplospheres
        .map((h) => hoplosferaDoCatalogo(h.catalog)?.nome)
        .filter(Boolean)
        .join(', '),
    ),
    campo('Veículo Pessoal', veiculo && INFO_DA_ESTRUTURA[veiculo].nome),
    campo(
      'Módulos do veículo',
      veiculo &&
        d.vehicle.modules
          .map((m) => {
            const nome = m.name.trim() || moduloDoCatalogo(m.catalog)?.nome || 'Módulo'
            return m.active ? `${nome} (ativo)` : nome
          })
          .join(', '),
    ),
  )
}

/** A ficha de Fabula Ultima como documento, para baixar. */
export function paraBaixar(d: DadosFu): No[] {
  if (d.kind === 'npc') return npc(d)
  return [
    ...campo('Identidade', d.traits.identity),
    ...campo('Tema', d.traits.theme),
    ...campo('Origem', d.traits.origin),
    ...campo('Pronomes', d.traits.pronouns),
    ...campo('Nível', d.level),
    ...campo('EXP', d.exp),
    ...atributosEDefesas(d),
    ...secao(
      'Laços',
      lista(
        d.bonds
          .filter((b) => b.name.trim() || forcaDoBond(b))
          .map((b) => {
            const emocoes = PARES_DE_EMOCAO.flat()
              .filter((e) => b[e])
              .map((e) => NOME_DA_EMOCAO[e].toLowerCase())
            return `${b.name.trim() || 'Laço'}${emocoes.length ? `: ${emocoes.join(', ')}` : ''}`
          }),
      ),
    ),
    ...classes(d),
    ...secao(
      'Equipamento',
      ...(['mainHand', 'offHand', 'armor', 'accessory'] as const).map((espaco) => {
        const item = itemPorId(d, equipadoNoEspaco(d, espaco))
        return campo(NOME_DO_ESPACO[espaco], item?.name)
      }),
      campo('Zênites', d.inventory.zenit),
      subsecao(
        'Ataques',
        tabela(
          ['Ataque', 'Precisão', 'Dano', 'Observações'],
          armasNasMaos(d).map((a) => {
            const n = numerosDoAtaque(d, a)
            const [x, y] = parDoAtaque(d, a)
            return [
              a.nome,
              `${sigla(x)} + ${sigla(y)} ${sinal(n.bonusDePrecisao)}`,
              dano(n.n, n.tipoDeDano),
              n.magica && 'mira a Defesa Mágica',
            ]
          }),
        ),
      ),
      subsecao(
        'Mochila',
        lista(
          d.inventory.items.map((i) =>
            juntar(i.name || 'Item', resumoDoItem(i), linhaDaQuality(i), i.qualities, i.notes),
          ),
        ),
      ),
      subsecao(
        'Materiais',
        lista(d.materials.map((m) => juntar(`${m.qty}× ${m.name || 'Material'}`, m.note))),
      ),
    ),
    ...magia(d),
    ...extras(d),
    ...secao(
      'Projetos',
      ...d.projects.map((p) =>
        subsecao(
          p.name || 'Projeto',
          campo('Progresso', `${p.progress} de ${progressoPedido(p)}`),
          campo('Ingrediente', p.ingredient),
          campo('Defeito', p.flaw && (p.flawText || 'sim')),
          textoLivre(p.notes),
        ),
      ),
    ),
  ]
}
