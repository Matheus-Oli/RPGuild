import * as c from '../calculos'
import { ATRIBUTOS, NIVEIS_DE_MAGIA, PERICIAS, TAMANHOS, type DadosDnd2024 } from '../dados'
import { efeitosDosAjustes } from './ataques'
import { calcular } from './calcular'
import { identidadeCarregada, temRef, type Catalogo } from './catalogo'
import { simples, type Numeros } from './numeros'

/**
 * O motor da ficha de D&D 2024 (`dnd2024/motor/`), sem React: `numerosDaFicha` é o ponto de
 * entrada. Ficha sem `ref` (customizada) ou com a identidade ainda carregando: os números
 * provisórios de `calculos.ts`; com o catálogo: `calcular`.
 */

export { calcular, proficienciaDoNivel } from './calcular'
export {
  bonusDoAtaque,
  danoDoAtaque,
  dobrarDados,
  type DanoDoAtaque,
  type BonusDoAtaque,
} from './ataques'
export {
  CATALOGO_VAZIO,
  fontesDaFicha,
  identidadeCarregada,
  refsDaFicha,
  temRef,
  type Catalogo,
  type Fonte,
} from './catalogo'
export {
  atributoDaMagia,
  cargaDaFicha,
  danoDaMagia,
  lerRef,
  magiaNaFicha,
  peloNivel,
  nomeDoItem,
  pesoDoItem,
  preRequisitoNaoCumprido,
  type Leitura,
} from './leitura'
export {
  comSinal,
  explicar,
  type AtivacaoDaFicha,
  type ConjuracaoDaClasse,
  type EfeitoDaRolagem,
  type ModosDoD20,
  type Numero,
  type Numeros,
  type Parte,
  type RecursoDaFicha,
} from './numeros'

/** Os números do `calculos.ts` (sem catálogo), no mesmo formato do motor e sem partes. */
export function provisorios(d: DadosDnd2024): Numeros {
  const mapa = <K extends string, V>(chaves: readonly K[], f: (k: K) => V) =>
    Object.fromEntries(chaves.map((k) => [k, f(k)])) as Record<K, V>
  const opcional = (v: number | undefined) => (v === undefined ? undefined : simples(v))
  const { speedMeters } = d.manual
  return {
    doCatalogo: false,
    nivel: c.nivelTotal(d),
    proficiencia: simples(c.bonusDeProficiencia(d)),
    atributos: mapa(ATRIBUTOS, (a) => ({
      valor: simples(c.valorDoAtributo(d, a)),
      mod: c.modDoAtributo(d, a),
    })),
    testesDeAtributo: mapa(ATRIBUTOS, (a) => simples(c.testeDoAtributo(d, a))),
    salvaguardas: mapa(ATRIBUTOS, (a) => ({
      treino: c.proficienteNaSalvaguarda(d, a) ? ('proficient' as const) : ('none' as const),
      bonus: simples(c.salvaguarda(d, a)),
    })),
    pericias: mapa(PERICIAS, (p) => ({
      treino: c.nivelNaPericia(d, p),
      bonus: simples(c.pericia(d, p)),
    })),
    passivas: {
      perception: simples(c.passiva(d, 'perception')),
      investigation: simples(c.passiva(d, 'investigation')),
      insight: simples(c.passiva(d, 'insight')),
    },
    iniciativa: simples(c.iniciativa(d)),
    ca: simples(c.classeDeArmadura(d)),
    pvMaximo: simples(c.pvMaximo(d)),
    deslocamento: {
      walk: simples(c.deslocamento(d)),
      swim: opcional(speedMeters.swim),
      climb: opcional(speedMeters.climb),
      fly: opcional(speedMeters.fly),
      burrow: opcional(speedMeters.burrow),
    },
    deslocamentoDoCatalogo: false,
    tamanho: { valor: d.manual.size, opcoes: [...TAMANHOS], doCatalogo: false },
    sentidos: [],
    defesas: [],
    proficiencias: { armor: [], weapon: [], tool: [], language: [] },
    conjuracao: {
      atributo: d.manual.spellcastingAbility,
      doCatalogo: false,
      cd: simples(c.cdDeMagia(d)),
      ataque: simples(c.ataqueDeMagia(d)),
      porAtributo: mapa(ATRIBUTOS, (a) => {
        const base = c.bonusDeProficiencia(d) + c.modDoAtributo(d, a)
        return {
          cd: simples(8 + base + c.ajuste(d, 'spellSaveDc')),
          ataque: simples(base - c.penalidadeDeExaustao(d) + c.ajuste(d, 'spellAttack')),
        }
      }),
      porClasse: [],
    },
    espacos: {
      doCatalogo: false,
      magia: NIVEIS_DE_MAGIA.map((n) => d.manual.slotsMax[n]),
      pacto: null,
      origem: '',
    },
    recursos: [],
    ativacoes: [],
    armaduraPesada: false,
    exaustao: {
      nivel: d.exhaustion,
      penalidadeD20: 2 * d.exhaustion,
      morte: d.exhaustion >= 6,
    },
    semTreinoEmArmadura: null,
    efeitosDeRolagem: efeitosDosAjustes(d),
    ataquesPorAcao: 1,
    carga: { capacidade: simples(c.valorDoAtributo(d, 'str') * 7.5) },
    avisos: [],
  }
}

let ultimo: { d: DadosDnd2024; cat: Catalogo | undefined; numeros: Numeros } | null = null

/**
 * Os números da ficha: com `ref` e o catálogo carregado, os do motor; senão, os provisórios.
 * Guarda a última conta (os cards pedem os mesmos números a cada render).
 */
export function numerosDaFicha(d: DadosDnd2024, cat?: Catalogo): Numeros {
  if (ultimo && ultimo.d === d && ultimo.cat === cat) return ultimo.numeros
  const numeros =
    cat && temRef(d) && identidadeCarregada(d, cat) ? calcular(d, cat) : provisorios(d)
  ultimo = { d, cat, numeros }
  return numeros
}
