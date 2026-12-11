import type { Feitico } from './dados'

/**
 * O catálogo de feitiços: o Grimório do livro (cap. 12, p. 240–265), só com nome, custos e tempo
 * de conjuração, e um resumo curto do efeito escrito por nós (nunca o texto do livro). Custo vazio
 * = não custa; custo variável fica vazio, com a explicação em `nota`, e o jogador preenche na ficha
 * antes de conjurar.
 */

export type GrupoDeFeiticos = 'feiticos' | 'contactar' | 'divindades' | 'invocar' | 'portais'

export const NOME_DO_GRUPO_DE_FEITICOS: Record<GrupoDeFeiticos, string> = {
  feiticos: 'Feitiços',
  contactar: 'Contactar criaturas',
  divindades: 'Contactar, convocar e dispersar divindades',
  invocar: 'Invocar e vincular',
  portais: 'Portais',
}

export interface FeiticoDoCatalogo {
  slug: string
  nome: string
  grupo: GrupoDeFeiticos
  pm: string
  san: string
  pod: string
  tempo: string
  resumo: string
  /** O custo que muda com o uso ("1 PM por pedra"). */
  nota?: string
}

type Linha = [
  nome: string,
  pm: string,
  san: string,
  pod: string,
  tempo: string,
  resumo: string,
  nota?: string,
]

// Uma linha por feitiço, como no Grimório.
// prettier-ignore
const FEITICOS: Linha[] = [
  ['Abençoar Lâmina', '', '1d4', '5', '1 hora', 'Prepara uma lâmina de metal puro, com um sacrifício de sangue, para ferir criaturas que armas comuns não ferem.'],
  ['Abraço de Nyogtha', '1', '1d20', '', 'Instantâneo', 'Num teste resistido de POD, aperta o coração de um alvo ao alcance da voz: 1D3 PV por rodada enquanto o conjurador mantém.', 'mais 2 PM por ponto de dano causado na rodada'],
  ['Alerta', '', '', '', '5 rodadas', 'Um círculo de pedras brancas vira um alarme: o conjurador sente quando algo o atravessa.', '1 PM por pedra'],
  ['Banimento de Yde Etad', '1d4+3', '1d4', '', 'Variável (no mínimo 1 hora)', 'Manda de volta para casa, de vez, uma entidade de outra dimensão que age por conta própria.', 'cada conjurador paga'],
  ['Canção de Hastur', '1d4', '1d4', '', '3 rodadas até começar', 'Um lamento que faz a carne do alvo ferver em bolhas e apodrecer, ferindo a cada rodada.', 'PM e Sanidade a cada rodada'],
  ['Cântico de Thoth', '10', '1d4', '', '30 minutos', 'Clareia a mente: um dado de bônus num problema intelectual (traduzir, decifrar, aprender um feitiço).'],
  ['Causar/Curar Cegueira', '8', '2d6', '', '1 dia', 'Num teste resistido de POD, cega o alvo de vez; a versão inversa devolve a visão.', 'a Sanidade só para causar'],
  ['Consumir Semblante', '', '1d20', '5', 'Vários dias', 'Um ritual longo que dá ao conjurador a aparência de outra pessoa.', '10 PM a cada 6 horas de ritual'],
  ['Criar Barreira de Naach-Tith', '', '1d10', '', '1 minuto', 'Ergue uma barreira invisível; cada PM gasto soma força para ela resistir a ataques.', 'PM à vontade de cada participante'],
  ['Criar Névoa de R’lyeh', '2', '', '', 'Instantâneo', 'Faz surgir uma névoa espessa logo à frente do conjurador.'],
  ['Criar Zumbi', '16', '1d6', '', '1 semana', 'Ergue um cadáver como servo morto-vivo.'],
  ['Crux Ansata de Prinn', '', '1d6', '25', 'Dias', 'Encanta um ankh de metal puro capaz de banir certas criaturas do Mythos.'],
  ['Decomposição Verde', '15', '2d8', '10', '1 dia', 'Maldição que, num teste resistido de POD, transforma o alvo num monte de mofo verde.'],
  ['Deformação Corporal de Gorgoroth', '6', '2d6', '5', '1D6+4 minutos', 'O conjurador muda a própria forma, mantendo as próprias capacidades.', '6 PM ou mais'],
  ['Devastar', '3', '1', '', '1 rodada', 'Num teste resistido de POD, um alvo a até 10 m fica incapacitado por dores fortes.'],
  ['Dissolver a Carne', '', '1d6', '', '5 rodadas', 'Derrete carne; em alguém vivo, causa deformações e dano.', '1 PM por 15 de TAM de carne morta (1D4 de SAN) ou 5 PM por 15 de TAM de carne viva (1D6 de SAN)'],
  ['Dominação', '1', '1', '', 'Instantâneo', 'Num teste resistido de POD, o alvo obedece ao conjurador por uma rodada.'],
  ['Encantar Adaga Sacrificial', '', '', '30', '1 semana', 'Cria uma adaga que guarda o POD das vítimas sacrificadas com ela.'],
  ['Encantar Apito', '', '1d4', '', '1 dia', 'Encanta um apito de prata e ferro meteórico: cada POD gasto soma 2% para Invocar/Vincular Byakhee.', 'POD à vontade'],
  ['Encantar Faca', '', '1d4', '', '2 horas', 'Encanta uma faca de metal puro que ajuda a conjurar outros feitiços.', 'POD à vontade'],
  ['Encantar Flautas', '', '1d6', '', '3 horas ou mais', 'Encanta flautas de metal que ajudam a conjurar certos feitiços.', 'PM à vontade'],
  ['Encantar Livro', '', '1d4', '', '3 dias', 'Encanta o livro do Invocar/Vincular Vampiro Estelar: cada POD gasto soma 2% à chance.', 'POD à vontade'],
  ['Encarquilhar', '', '', '', 'Instantâneo', 'Fere o corpo de um alvo à vista; o dano cresce com os PM investidos.', 'PM à vontade, e metade deles em Sanidade'],
  ['Enevoar Memória', '1d6', '1d2', '', 'Instantâneo', 'Bloqueia a lembrança consciente que o alvo tem de um acontecimento.'],
  ['Enfeitiçar Vítima', '2', '1d6', '', '1 rodada', 'Depois de uma conversa calma e um teste resistido de POD, o alvo fica entorpecido e mudo.'],
  ['Espelho de Tarkhun Atep', '5', '1', '', 'Meio dia', 'Projeta a imagem do conjurador num espelho que a vítima está olhando, em qualquer lugar da Terra.'],
  ['Feitiço de Morte', '24', '3d10', '', '1D3 rodadas', 'Com testes resistidos de POD, faz pegar fogo uma vítima a até 10 m.'],
  ['Gorgolejo das Profundezas', '8', '1d6', '', '1 rodada', 'Enche de água do mar os pulmões de um alvo à vista: 1D8 de dano por rodada até ele expelir.'],
  ['Implantar Medo', '12', '1d6', '', 'Instantâneo', 'O alvo é tomado de pavor e foge para um lugar onde se sinta seguro.'],
  ['Infundir Hidromel Espacial', '20', '', '', 'Muitos dias', 'Prepara uma bebida dourada que protege o viajante no vazio do espaço.', '20 PM por dose; a viagem cobra mais PM e Sanidade'],
  ['Maldição da Casca Pútrida', '5', '10', '', '1 hora', 'Ilusão: a vítima vê a própria pele apodrecer e perde Sanidade.'],
  ['Maldição Pavorosa de Azathoth', '4', '1d6', '', '1 rodada', 'Pronunciando o nome secreto, num teste resistido de POD, drena 3D6 de POD do alvo.'],
  ['Mau Olhado', '10', '1d4', '', '1 rodada', 'Dá má sorte a um alvo à vista: os testes de Sorte dele valem a metade e ele não gasta Sorte.'],
  ['Onda do Oblívio', '30', '1d8', '', '1 hora', 'Ergue uma onda violenta na direção escolhida; o conjurador precisa estar no mar.'],
  ['Palavras de Poder', '3', '1d6', '', '10 minutos ou mais', 'Num discurso, conquista e inflama uma multidão.', '3 PM ou mais a cada 10 minutos'],
  ['Pó de Ibn-Ghazi', '1', '', '', '2 dias para preparar, 1 rodada para usar', 'Um pó que, soprado, deixa visível por um momento o que é invisível.', 'por dose'],
  ['Pó de Suleiman', '10', '', '', '1 rodada por dose', 'Um pó que fere criaturas de fora deste mundo.', 'para 3 doses'],
  ['Proteger a Carne', '', '1d4', '', '5 rodadas', 'Cada PM dá 1D6 pontos de armadura contra ataques comuns, gastos ao bloquear dano; dura 24 horas.', 'PM à vontade'],
  ['Punho de Yog-Sothoth', '', '1d6', '', 'Instantâneo', 'Uma força invisível golpeia um alvo à vista; cada PM soma 2D10 de FOR ao golpe.', 'PM à vontade, mais 1 a cada 10 m além dos primeiros 10'],
  ['Rajada Mental', '10', '1d3', '', 'Instantâneo', 'Num teste resistido de POD, o alvo perde 5 de Sanidade e fica temporariamente insano.'],
  ['Repartir o Ka', '10', '2d10', '5', '1 dia por órgão', 'Guarda parte da vida do conjurador num órgão escondido, que o protege da morte.', 'por órgão'],
  ['Ressequir Membro', '8', '1d6', '', 'Instantâneo', 'Num teste resistido de POD, murcha um braço ou uma perna do alvo: dano e perda permanente de CON.'],
  ['Ressurreição', '3', '1d10', '', '1 ou 2 rodadas', 'Traz um morto de volta a partir dos seus sais; ao contrário, desfaz em pó.'],
  ['Símbolo Ancestral', '', '', '10', '1 hora', 'Um sinal em forma de estrela que barra a passagem de muitas criaturas do Mythos.'],
  ['Símbolo Vermelho de Shudde M’ell', '3', '1d8', '', '1 rodada', 'Um símbolo vermelho traçado no ar que mata de forma horrível quem estiver perto.', 'e 1 PV por rodada enquanto dura'],
  ['Símbolo Vooriano', '1', '1', '', '1 rodada', 'Um gesto que ajuda a conjurar e, dizem, faz criaturas do Mythos hesitarem.'],
  ['Sugestão Mental', '', '1d4', '', '3 rodadas', 'Comanda um alvo humano à vista, que faz o que for mandado.', 'PM à vontade'],
  ['Transferência Mental', '10', '1d10', '', '5 rodadas ou mais', 'Troca de corpo com o alvo, para sempre.'],
  ['Troca de Mentes', '1d6+10', '1d3', '', '1 hora', 'Troca de mente com outra pessoa por um tempo; fica mais barato a cada uso.', 'na primeira vez, 1/5 do POD do alvo; depois cai 1 por uso'],
]

/** Contactar uma criatura: [nome, PM]. Todos custam 1D3 de Sanidade e levam 1D6+4 rodadas. */
const CONTACTAR: [string, string][] = [
  ['Abissal', '3'],
  ['Cão de Tíndalos', '7'],
  ['Carniçal', '5'],
  ['Chthoniano', '5'],
  ['Coisa-Rato', '2'],
  ['Espíritos dos Mortos', '3'],
  ['Gnoph-Keh', '6'],
  ['Habitante da Areia', '3'],
  ['Mi-Go', '8'],
  ['Pólipo Voador', '9'],
  ['Prole Amorfa', '3'],
  ['Prole Estelar de Cthulhu', '6'],
  ['Ser Ancestral', '3'],
  ['Serviçal dos Deuses Exteriores', '14'],
  ['Yithiano', '4'],
]

/** O artigo de quem é chamado ("uma Coisa-Rato"); sem entrada, "um". */
const ARTIGO: Record<string, string> = {
  'Coisa-Rato': 'uma',
  'Espíritos dos Mortos': 'os',
  'Prole Amorfa': 'uma',
  'Prole Estelar de Cthulhu': 'uma',
  'Cria Negra': 'uma',
}

const DEUSES_PARA_CONTACTAR = [
  'Chaugnar Faugn',
  'Cthulhu',
  'Eihort',
  'Nodens',
  'Nyarlathotep',
  'Tsathoggua',
  'Y’golonac',
]
const DEUSES_PARA_CONVOCAR = [
  'Azathoth',
  'Cthugha',
  'Hastur',
  'Ithaqua',
  'Nyogtha',
  'Shub-Niggurath',
  'Yog-Sothoth',
]

const CRIATURAS_PARA_INVOCAR = [
  'Byakhee',
  'Cria Negra',
  'Espreitador Dimensional',
  'Horror Caçador',
  'Noitesguio',
  'Serviçal dos Deuses Exteriores',
  'Vampiro de Fogo',
  'Vampiro Estelar',
]

// prettier-ignore
const PORTAIS: Linha[] = [
  ['Criar Portal', '', '', '', '1 hora por POD gasto', 'Cria uma passagem para outro lugar; atravessá-la custa PM e 1 de Sanidade.', 'POD conforme a distância'],
  ['Caixas-Portal', '', '', '1', '5 horas', 'Duas caixas gêmeas viram as pontas de um portal.', 'atravessar custa como um portal'],
  ['Encontrar Portal', '1', '1d3', '', '20 a 60 minutos', 'Revela qualquer portal à vista do conjurador.'],
  ['Portal Temporal', '', '', '', '1 hora por POD gasto', 'Como Criar Portal, mas leva a outro tempo.', 'POD conforme os anos'],
  ['Vislumbrar Portal', '', '', '', '3 rodadas', 'Deixa ver o outro lado de um portal sem atravessá-lo.', 'PM e Sanidade variáveis'],
]

const paraSlug = (nome: string) =>
  nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const daLinha =
  (grupo: GrupoDeFeiticos) =>
  ([nome, pm, san, pod, tempo, resumo, nota]: Linha): FeiticoDoCatalogo => ({
    slug: paraSlug(nome),
    nome,
    grupo,
    pm,
    san,
    pod,
    tempo,
    resumo,
    ...(nota ? { nota } : {}),
  })

export const FEITICOS_DO_CATALOGO: FeiticoDoCatalogo[] = [
  ...FEITICOS.map(daLinha('feiticos')),
  ...CONTACTAR.map(([quem, pm]) =>
    daLinha('contactar')([
      `Contactar ${quem}`,
      pm,
      '1d3',
      '',
      '1D6+4 rodadas',
      `Chama ${ARTIGO[quem] ?? 'um'} ${quem === 'Espíritos dos Mortos' ? 'espíritos dos mortos' : quem} para conversar e negociar. Ver a criatura também custa Sanidade.`,
      quem === 'Espíritos dos Mortos' ? '3 PM ou mais' : undefined,
    ]),
  ),
  ...DEUSES_PARA_CONTACTAR.map((deus) =>
    daLinha('divindades')([
      `Contactar Divindade: ${deus}`,
      '',
      '1d6',
      '5',
      '1D6+4 rodadas',
      `Abre comunicação com ${deus}, quase sempre por sonhos ou visões. A resposta raramente sai barata.`,
    ]),
  ),
  ...DEUSES_PARA_CONVOCAR.map((deus) =>
    daLinha('divindades')([
      `Convocar ${deus}`,
      '',
      '1d10',
      '',
      '1 a 100 minutos',
      `Traz ${deus} (ou um avatar) até o conjurador. Quase sempre uma péssima ideia.`,
      '1 PM ou mais por participante; a Sanidade só do conjurador',
    ]),
  ),
  daLinha('divindades')([
    'Dispersar Divindade',
    '',
    '',
    '',
    '1 minuto, mais 1 rodada por participante',
    'Manda embora uma divindade presente; a chance cresce com os PM doados.',
    '1 PM ou mais por participante',
  ]),
  ...CRIATURAS_PARA_INVOCAR.map((quem) =>
    daLinha('invocar')([
      `Invocar/Vincular ${quem}`,
      '',
      '1d4',
      '',
      '5 minutos por PM gasto',
      `Chama ${ARTIGO[quem] ?? 'um'} ${quem} e, com o vínculo, dá ordens à criatura.`,
      'PM à vontade (cada um soma à chance)',
    ]),
  ),
  daLinha('invocar')([
    'Vinculação Independente',
    '',
    '1',
    '',
    '1 rodada',
    'Tenta dar uma ordem a uma criatura que chegou sem vínculo ou foi encontrada solta.',
  ]),
  ...PORTAIS.map(daLinha('portais')),
]

export const feiticoDoCatalogo = (slug: string) => FEITICOS_DO_CATALOGO.find((f) => f.slug === slug)

/** O feitiço do catálogo como vai para a ficha (a nota do custo entra no resumo). */
export function feiticoParaAFicha(f: FeiticoDoCatalogo): Omit<Feitico, 'id'> {
  return {
    catalog: f.slug,
    name: f.nome,
    mp: f.pm,
    san: f.san,
    pow: f.pod,
    castingTime: f.tempo,
    summary: f.nota ? `${f.resumo} Custo: ${f.nota}.` : f.resumo,
    notes: '',
    cast: false,
  }
}
