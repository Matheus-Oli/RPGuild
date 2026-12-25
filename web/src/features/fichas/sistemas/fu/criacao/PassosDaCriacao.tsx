import { Dices } from 'lucide-react'
import { useState } from 'react'
import { Escolha, type OpcaoDaEscolha } from '@/components/comum/Escolha'
import { rolarSemFicha } from '@/lib/api/rolagens'
import { SeletorDeRetrato } from '../../../SeletorDeRetrato'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { BotaoRemover } from '../../../componentes/ListaEditavel'
import { BotaoDeRolar } from '../../coc/criacao/PassoCaracteristicas'
import { BotaoArmaPersonalizada } from '../cards/ArmaPersonalizada'
import { Bloco, Cartoes } from '../../dnd2024/criacao/componentes'
import { Bonds } from '../cards/Bonds'
import { Classes } from '../cards/Classes'
import { Gadgets } from '../cards/Projects'
import { Espaco, Marciais } from '../cards/Equipamento'
import { Arcanos, Feiticos } from '../cards/Feiticos'
import { BotaoItemRaro } from '../cards/ItemRaro'
import { classeDoCatalogo, NOME_DO_ATLAS } from '../classes'
import { ATRIBUTOS, type Atributo, type Dado } from '../dados'
import { ARMADURAS, ARMAS, ESCUDOS, type EquipamentoDoCatalogo } from '../equipamento'
import { vagasDeFeiticos } from '../feiticos'
import { EQUIPAMENTOS, itemDaCriacao, useDaCampanha } from '../homebrew'
import {
  adicionar,
  espacoDoItem,
  motivoParaNaoComprar,
  motivoParaNaoComprarItem,
} from '../inventario'
import { numerosDaArma, slTotal } from '../motor'
import { NIVEIS_DO_ATRIBUTO } from '../niveis'
import { NOME_DO_ESPACO, NOME_DO_TIPO, resumoDoItem } from '../resumoDoItem'
import { NOME_DO_ATRIBUTO, PRONOMES, TRAITS } from '../textos'
import { CLASSICOS, classicoDoId } from './classicos'
import {
  aplicarClassico,
  atributosFinais,
  dadosQueSobram,
  dinheiroRolado,
  estadoInicial,
  FORMULA_DO_DINHEIRO,
  gasto,
  MULTIPLICADOR_DO_DINHEIRO,
  NIVEL_MAXIMO,
  NIVEL_MINIMO,
  orcamento,
  perfilDoId,
  PERFIS,
  sobra,
  subidasDevidas,
  ZENIT_DA_CRIACAO,
  ZENIT_POR_NIVEL_A_MAIS,
  type EstadoDaCriacao,
} from './estado'
import {
  juntarIdentidade,
  sortear,
  TEMAS,
  type PedacoDaIdentidade,
  type Sorteio,
} from './identidade'
import type { PropsDoPasso } from './passos'

const sigla = (a: Atributo) => NOME_DO_ATRIBUTO[a].sigla

// ---------------------------------------------------------------- 1. Traits e nível

/** Passo 1: Personagem Clássico (atalho), os três Traits com as ideias do livro e o nível. */
export function PassoConceito(p: PropsDoPasso) {
  const { estado: e, mudar, mudarDados } = p
  const d = e.dados
  const classico = classicoDoId(e.classico)
  return (
    <>
      <Bloco titulo="Personagem Clássico (opcional)">
        <p className="fx-pq">
          Um arquétipo de nível 5 do livro (p. 172–175) como ponto de partida: preenche atributos,
          classes, feitiços e equipamento. Você revisa cada passo antes de criar.
        </p>
        <Escolha
          rotulo="Personagem Clássico"
          placeholder="Começar do zero"
          valor={e.classico ?? ''}
          opcoes={CLASSICOS.map((c) => ({
            valor: c.id,
            rotulo: c.nome,
            detalhe: [c.livro ? NOME_DO_ATLAS[c.livro] : null]
              .concat(
                c.classes.map((k) => {
                  const nivel = k.skills.reduce((s, [, sl]) => s + sl, 0)
                  return `${classeDoCatalogo(k.classe)?.nome ?? k.classe} ${nivel}`
                }),
              )
              .filter(Boolean)
              .join(' · '),
          }))}
          aoMudar={(id) => {
            const c = classicoDoId(id)
            if (c) mudar(aplicarClassico(e, c))
          }}
        />
        {classico && (
          <p className="cr-nota">
            Preenchido com {classico.nome}.{' '}
            <button
              type="button"
              className="bj-link"
              onClick={() => {
                const zero = estadoInicial()
                mudar({
                  ...zero,
                  dados: { ...zero.dados, traits: d.traits, level: d.level, bonds: d.bonds },
                  nome: e.nome,
                  retrato: e.retrato,
                  subidas: e.subidas,
                  dinheiro: e.dinheiro,
                })
              }}
            >
              Começar do zero
            </button>
          </p>
        )}
      </Bloco>
      <Bloco titulo="Traços">
        <p className="fx-pq">
          Identidade, Tema e Origem (p. 156–159): frases curtas que você invoca com Pontos de Fabula
          para rolar de novo.
        </p>
        {TRAITS.map(([chave, rotulo, exemplo]) => (
          <div key={chave} className="fu-cr-trait">
            <label className="ed-campo">
              <span className="lb">{rotulo}</span>
              <input
                value={d.traits[chave]}
                maxLength={80}
                autoComplete="off"
                placeholder={exemplo}
                data-autofoco={chave === 'identity' || undefined}
                onChange={(ev) => mudarDados({ traits: { [chave]: ev.target.value } })}
              />
            </label>
            {chave === 'identity' && (
              <IdeiasDeIdentidade aoUsar={(v) => mudarDados({ traits: { identity: v } })} />
            )}
            {chave === 'theme' && (
              <div className="bj-chips fu-temas" role="group" aria-label="Temas sugeridos">
                {TEMAS.map((t) => (
                  <button
                    key={t.nome}
                    type="button"
                    className="bj-chip"
                    title={t.dica}
                    aria-pressed={d.traits.theme === t.nome}
                    onClick={() => mudarDados({ traits: { theme: t.nome } })}
                  >
                    {t.nome}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </Bloco>
      <Bloco titulo="Nível">
        <label className="ed-campo fu-cr-nivel">
          <span className="lb">
            Nível do personagem
            <DicaInfo
              texto={`O livro começa no nível ${NIVEL_MINIMO}. Acima dele, cada nível dá +${ZENIT_POR_NIVEL_A_MAIS} zênites para o equipamento; nos níveis ${NIVEIS_DO_ATRIBUTO.join(' e ')}, um atributo sobe um tamanho.`}
            />
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={NIVEL_MINIMO}
            max={NIVEL_MAXIMO}
            value={d.level}
            onChange={(ev) => {
              const n = Math.round(Number(ev.target.value))
              if (Number.isFinite(n))
                mudarDados({ level: Math.min(NIVEL_MAXIMO, Math.max(NIVEL_MINIMO, n)) })
            }}
          />
        </label>
        <p className="fx-pq">
          {d.level} níveis para dividir entre as classes · {orcamento(d.level)} zênites para o
          equipamento
          {subidasDevidas(d.level) > 0 &&
            ` · ${subidasDevidas(d.level) > 1 ? 'dois atributos sobem' : 'um atributo sobe'} um tamanho`}
          .
        </p>
      </Bloco>
    </>
  )
}

const PEDACOS: { id: PedacoDaIdentidade; rotulo: string }[] = [
  { id: 'conceito', rotulo: 'Conceito' },
  { id: 'adjetivo', rotulo: 'Adjetivo' },
  { id: 'detalhe', rotulo: 'Detalhe' },
]

/** As tabelas de Identidade (p. 156–157): sorteia cada pedaço (d6 + d20) e junta numa ideia. */
function IdeiasDeIdentidade({ aoUsar }: { aoUsar: (v: string) => void }) {
  const [aberto, setAberto] = useState(false)
  const [p, setP] = useState<Record<PedacoDaIdentidade, Sorteio | null>>({
    conceito: null,
    adjetivo: null,
    detalhe: null,
  })
  const tudo = () =>
    setP({
      conceito: sortear('conceito'),
      adjetivo: sortear('adjetivo'),
      detalhe: sortear('detalhe'),
    })
  if (!aberto)
    return (
      <button
        type="button"
        className="bj-link fu-cr-ideias-bt"
        onClick={() => {
          setAberto(true)
          tudo()
        }}
      >
        <Dices aria-hidden="true" size={15} strokeWidth={1.8} /> Sortear uma ideia nas tabelas do
        livro
      </button>
    )
  const ideia = juntarIdentidade(p)
  return (
    <div className="fu-cr-ideias">
      {PEDACOS.map(({ id, rotulo }) => (
        <div key={id} className="fu-cr-ideia">
          <span className="lb">{rotulo}</span>
          <span className="fu-cr-ideia-txt">
            <b>{p[id]?.texto ?? '—'}</b>
            {p[id] && (
              <span className="fx-pq num">
                {p[id].d6 != null ? `d6 ${p[id].d6} · ` : ''}d20 {p[id].d20}
              </span>
            )}
          </span>
          <span className="fu-cr-ideia-bts">
            <button
              type="button"
              className="fu-botao"
              title={`Sortear outro ${rotulo.toLowerCase()}`}
              onClick={() => setP((x) => ({ ...x, [id]: sortear(id) }))}
            >
              <Dices aria-hidden="true" size={14} strokeWidth={1.8} />
              <span className="sr-only">Sortear outro {rotulo.toLowerCase()}</span>
            </button>
            {p[id] && (
              <button
                type="button"
                className="bj-link"
                onClick={() => setP((x) => ({ ...x, [id]: null }))}
              >
                Tirar
              </button>
            )}
          </span>
        </div>
      ))}
      <p className="fu-cr-ideia-final">{ideia ? `“${ideia}”` : 'Sorteie ao menos um pedaço.'}</p>
      <span className="fx-row fu-cr-ideia-acoes">
        <button type="button" className="fu-botao" onClick={tudo}>
          Sortear tudo
        </button>
        <button
          type="button"
          className="fu-botao fu-rolar"
          disabled={!ideia}
          onClick={() => aoUsar(ideia)}
        >
          Usar esta Identidade
        </button>
        <button type="button" className="bj-link" onClick={() => setAberto(false)}>
          Fechar
        </button>
      </span>
    </div>
  )
}

// ---------------------------------------------------------------- 2. Atributos

/** Passo 2: o perfil (p. 162), os dados nos quatro atributos e as subidas dos níveis 20 e 40. */
export function PassoAtributos({ estado: e, mudar }: PropsDoPasso) {
  const perfil = perfilDoId(e.perfil)
  const sobram = dadosQueSobram(e)
  const devidas = subidasDevidas(e.dados.level)
  const finais = atributosFinais(e)

  const escolherPerfil = (id: string) => {
    const novo = PERFIS.find((x) => x.id === id)
    if (!novo || novo.id === e.perfil) return
    // Jack of All Trades não tem o que distribuir: d8 em tudo.
    const base =
      novo.id === 'jack'
        ? { dex: 8, ins: 8, mig: 8, wlp: 8 }
        : { dex: null, ins: null, mig: null, wlp: null }
    mudar({ perfil: novo.id, base: base as EstadoDaCriacao['base'] })
  }

  /** Põe o dado no atributo; se o dado já está em outro, os dois trocam. */
  const porDado = (a: Atributo, v: Dado) => {
    const base = { ...e.base }
    const antes = base[a]
    if (!sobram.includes(v) && antes !== v) {
      const outro = ATRIBUTOS.find((x) => x !== a && base[x] === v)
      if (outro) base[outro] = antes
    }
    base[a] = v
    mudar({ base })
  }

  return (
    <>
      <Bloco titulo="Perfil">
        <Cartoes
          rotulo="Perfil de atributos"
          valor={e.perfil}
          aoEscolher={escolherPerfil}
          itens={PERFIS.map((x) => ({
            id: x.id,
            titulo: x.nome,
            subtitulo: x.dados.map((n) => `d${n}`).join(', '),
          }))}
        />
      </Bloco>
      {perfil && (
        <Bloco
          titulo="Dados nos atributos"
          extra={
            sobram.length > 0 ? (
              <span className="fx-pq">Faltam: {sobram.map((n) => `d${n}`).join(', ')}</span>
            ) : undefined
          }
        >
          <p className="fx-pq">
            Pense nas classes e nas armas: a Precisão rola dois atributos, e Defesa e Defesa Mágica
            são os dados de DES e AST.
          </p>
          <div className="fu-cr-atributos">
            {ATRIBUTOS.map((a) => (
              <div key={a} className="fu-cr-atributo">
                <span className="lb" title={NOME_DO_ATRIBUTO[a].nome}>
                  {sigla(a)} <span className="fx-pq">{NOME_DO_ATRIBUTO[a].nome}</span>
                </span>
                <Escolha
                  rotulo={`Dado de ${NOME_DO_ATRIBUTO[a].nome}`}
                  formato="botoes"
                  compacta
                  valor={e.base[a] == null ? '' : String(e.base[a])}
                  opcoes={[...new Set(perfil.dados)].map((n) => ({
                    valor: String(n),
                    rotulo: `d${n}`,
                  }))}
                  aoMudar={(v) => v && porDado(a, Number(v) as Dado)}
                />
              </div>
            ))}
          </div>
        </Bloco>
      )}
      {devidas > 0 && (
        <Bloco titulo={devidas > 1 ? 'Níveis 20 e 40' : 'Nível 20'}>
          <p className="fx-pq">Em cada um, um atributo sobe um tamanho (até d12).</p>
          {NIVEIS_DO_ATRIBUTO.slice(0, devidas).map((nivel, i) => {
            // O dado antes desta subida (sem ela), para desligar o que já está em d12.
            const sem = atributosFinais({
              ...e,
              subidas: e.subidas.map((x, j) => (j === i ? null : x)),
            })
            return (
              <div key={nivel} className="fu-cr-atributo">
                <span className="lb">Nível {nivel}</span>
                <Escolha
                  rotulo={`Atributo que sobe no nível ${nivel}`}
                  formato="botoes"
                  compacta
                  valor={e.subidas[i] ?? ''}
                  opcoes={ATRIBUTOS.map((a) => ({
                    valor: a,
                    rotulo: sigla(a),
                    desligada: sem[a] >= 12,
                  }))}
                  aoMudar={(v) => {
                    const subidas = [...e.subidas]
                    subidas[i] = (v || null) as Atributo | null
                    mudar({ subidas })
                  }}
                />
              </div>
            )
          })}
        </Bloco>
      )}
      <Bloco titulo="Como fica">
        <div className="cr-numeros">
          {ATRIBUTOS.map((a) => (
            <div key={a} className="cr-numero" title={NOME_DO_ATRIBUTO[a].nome}>
              <span className="lb">{sigla(a)}</span>
              <b>d{finais[a]}</b>
            </div>
          ))}
        </div>
        <p className="fx-pq">
          Sem classes nem equipamento: PV {e.dados.level + 5 * finais.mig} · PM{' '}
          {e.dados.level + 5 * finais.wlp} · Defesa {finais.dex} · Defesa Mágica {finais.ins}.
        </p>
      </Bloco>
    </>
  )
}

// ---------------------------------------------------------------- 3. Classes

/** Passo 3: o card Classes da ficha, com a regra das duas ou três classes (p. 160). */
export function PassoClasses({ estado: e, mestre }: PropsDoPasso) {
  const n = e.dados.level
  return (
    <Bloco titulo="Classes">
      <p className="fx-pq">
        {n === NIVEL_MINIMO
          ? 'Divida os 5 níveis entre duas ou três classes (p. 160).'
          : `Divida os ${n} níveis entre as classes, com pelo menos duas; no máximo três não dominadas ao mesmo tempo.`}{' '}
        Cada nível numa classe é um poder novo ou +1 NP num que acumula. A classe nova dá os
        benefícios iniciais; no nível 10 ela é dominada e dá um poder heroico.
      </p>
      <Classes criadaPeloMestre={mestre} />
      <Gadgets />
    </Bloco>
  )
}

// ---------------------------------------------------------------- 4. Bonds

export function PassoBonds({ lacosIniciais }: PropsDoPasso) {
  return (
    <Bloco titulo={lacosIniciais ? 'Laços (um Laço inicial)' : 'Laços (opcional)'}>
      <p className="fx-pq">
        Laços com pessoas, grupos ou lugares, com até três emoções (uma de cada par). Dá para criar
        agora ou durante o jogo.
        {lacosIniciais &&
          ' Esta mesa usa Laços Iniciais (p. 230): comece com pelo menos um Laço de uma só emoção.'}
      </p>
      <Bonds />
    </Bloco>
  )
}

// ---------------------------------------------------------------- 5. Feitiços

/** Passo 5: os feitiços pelo SL de cada lista e o Arcano de Bind and Summon. */
export function PassoFeiticos({ estado: e, rascunho }: PropsDoPasso) {
  const listas = vagasDeFeiticos(rascunho).some((l) => l.limite > 0) || e.dados.spells.length > 0
  const arcanos = slTotal(rascunho, 'bind-and-summon') > 0 || e.dados.arcana.bound.length > 0
  const falta = classicoDoId(e.classico)?.falta
  return (
    <>
      {listas && (
        <Bloco titulo="Feitiços">
          <p className="fx-pq">
            Magia Elemental, Magia Entrópica e Magia Espiritual ensinam um feitiço da lista por NP.
            {slTotal(rascunho, 'spell-mimic') > 0 &&
              ' Os feitiços de Imitação Mágica vêm das criaturas, durante o jogo.'}
          </p>
          <Feiticos />
        </Bloco>
      )}
      {arcanos && (
        <Bloco titulo="Arcanos">
          <p className="fx-pq">Vincular e Invocar: o Arcanista começa com um Arcano vinculado.</p>
          {falta && <p className="cr-nota">{falta}</p>}
          <Arcanos />
        </Bloco>
      )}
    </>
  )
}

// ---------------------------------------------------------------- 6. Equipamento

const GRUPOS: [string, EquipamentoDoCatalogo[]][] = [
  ['Armas', ARMAS],
  ['Armaduras', ARMADURAS],
  ['Escudos', ESCUDOS],
]

/**
 * Passo 6 (p. 164–165): o orçamento (500 zenit, +50 por nível acima do 5) em armas, armaduras e
 * escudos básicos (e Rare Items, se a mesa liberar); os equipados; e o dinheiro inicial, 2d6 × 10
 * rolados no servidor, somado ao que sobrou.
 */
export function PassoEquipamento(p: PropsDoPasso) {
  const {
    estado: e,
    mudar,
    mudarDados,
    rascunho,
    mestre,
    campanhaId,
    raroLiberado,
    armasPersonalizadas,
  } = p
  const d = e.dados
  const total = orcamento(d.level)
  const resta = sobra(e)
  const principal = d.inventory.items.find((i) => i.id === d.equipment.mainHand)
  const duasMaos = !!principal && !!numerosDaArma(principal)?.duasMaos

  const daCampanha = useDaCampanha(...EQUIPAMENTOS)
  const opcoes: OpcaoDaEscolha[] = [
    ...daCampanha.criacoes.map((c, i) => {
      const item = itemDaCriacao(c)
      const motivo = motivoParaNaoComprarItem(rascunho, item)
      return {
        ...daCampanha.opcoes[i],
        detalhe: motivo ?? `${item.cost} z`,
        desligada: !!motivo,
      }
    }),
    ...GRUPOS.flatMap(([grupo, itens]) =>
      itens
        .filter((x) => x.custo > 0)
        .map((x) => {
          const motivo = motivoParaNaoComprar(rascunho, x)
          return {
            valor: x.id,
            rotulo: x.nome,
            grupo,
            detalhe: motivo ?? `${x.custo} z`,
            desligada: !!motivo,
          }
        }),
    ),
  ]

  const rolar = async () => {
    const r = await rolarSemFicha(
      campanhaId,
      FORMULA_DO_DINHEIRO,
      `Dinheiro inicial da ficha nova (2d6 × ${MULTIPLICADOR_DO_DINHEIRO} zênites)`,
    )
    const dados = (r.results.find((t) => t.dice?.length)?.dice ?? []).map((x) => x.value)
    if (dados.length !== 2) throw new Error('A rolagem não voltou com os dois dados.')
    mudar({ dinheiro: dados })
  }

  return (
    <>
      <Bloco titulo="Compras">
        <p className="fx-pq">
          {mestre
            ? `NPC: sem limite de zênites (o personagem teria ${total}).`
            : `${total} zênites (${ZENIT_DA_CRIACAO}${d.level > NIVEL_MINIMO ? ` + ${ZENIT_POR_NIVEL_A_MAIS} × ${d.level - NIVEL_MINIMO} níveis` : ''}) para armas, armaduras e escudos${raroLiberado ? ' (e itens raros, pela regra da mesa)' : ' básicos'}. Item marcial só com a classe que libera.`}
        </p>
        <div className="cr-numeros">
          <div className="cr-numero">
            <span className="lb">Gasto</span>
            <b>{gasto(d)}</b>
          </div>
          <div className="cr-numero" data-aviso={resta < 0 || undefined}>
            <span className="lb">Sobra</span>
            <b>{mestre ? Math.max(0, resta) : resta}</b>
          </div>
        </div>
        <Marciais />
        <div className="fu-adicionar-itens">
          <Escolha
            rotulo="Comprar do livro"
            acao
            compacta
            placeholder="Comprar…"
            valor=""
            opcoes={opcoes}
            aoMudar={(id) => {
              if (daCampanha.adicionar(id)) return
              const x = GRUPOS.flatMap(([, l]) => l).find((i) => i.id === id)
              if (x && !motivoParaNaoComprar(rascunho, x))
                mudarDados((atual) => adicionar(atual, x))
            }}
          />
          {(raroLiberado || mestre) && <BotaoItemRaro soComprar />}
          {armasPersonalizadas && <BotaoArmaPersonalizada />}
        </div>
      </Bloco>
      <Bloco titulo="Mochila e equipados">
        {d.inventory.items.length === 0 ? (
          <p className="fx-pq">Nada comprado ainda.</p>
        ) : (
          <ul className="fu-mochila">
            {d.inventory.items.map((item) => {
              const espaco = espacoDoItem(d, item.id)
              return (
                <li key={item.id} className="fu-item">
                  <div className="fx-row fu-item-topo">
                    <b className="fu-item-nome">{item.name || NOME_DO_TIPO[item.kind]}</b>
                    {item.rare && <span className="fu-raro">Raro</span>}
                    {espaco && <span className="fu-equipado">{NOME_DO_ESPACO[espaco]}</span>}
                    <span className="fx-pq num">{item.cost} z</span>
                    <BotaoRemover
                      nome={item.name || 'item'}
                      onClick={() =>
                        mudarDados((atual) => ({
                          inventory: {
                            items: atual.inventory.items.filter((i) => i.id !== item.id),
                          },
                          equipment: Object.fromEntries(
                            (['mainHand', 'offHand', 'armor', 'accessory'] as const).map((k) => [
                              k,
                              atual.equipment[k] === item.id ? null : atual.equipment[k],
                            ]),
                          ),
                        }))
                      }
                    />
                  </div>
                  {resumoDoItem(item) && <span className="fx-pq">{resumoDoItem(item)}</span>}
                </li>
              )
            })}
          </ul>
        )}
        <div className="fu-espacos">
          {(['mainHand', 'offHand', 'armor', 'accessory'] as const).map((espaco) => (
            <Espaco key={espaco} espaco={espaco} ocupada={espaco === 'offHand' && duasMaos} />
          ))}
        </div>
      </Bloco>
      <Bloco titulo="Dinheiro inicial">
        {e.dinheiro ? (
          <p>
            2d6 = {e.dinheiro.join(' + ')} → <b className="num">{dinheiroRolado(e)}</b> zênites,
            mais <b className="num">{Math.max(0, resta)}</b> que sobraram:{' '}
            <b className="num">{Math.max(0, resta) + dinheiroRolado(e)} zênites</b> na ficha.
          </p>
        ) : (
          <>
            <p className="fx-pq">
              2d6 × 10 zênites, rolados uma vez só, somados ao que sobrar das compras (p. 165).
              {mestre && ' No NPC, é opcional.'}
            </p>
            <BotaoDeRolar rotulo="Rolar o dinheiro inicial" rolar={rolar} />
          </>
        )}
      </Bloco>
    </>
  )
}

// ---------------------------------------------------------------- 7. Nome e retrato

export function PassoDetalhes({ estado: e, mudar, mudarDados }: PropsDoPasso) {
  return (
    <Bloco titulo="Quem é o personagem">
      <SeletorDeRetrato
        retrato={e.retrato}
        aoMudar={(retrato) => mudar({ retrato })}
        nome={e.nome}
      />
      <label className="ed-campo">
        <span className="lb">Nome</span>
        <input
          data-autofoco
          value={e.nome}
          maxLength={80}
          autoComplete="off"
          placeholder="Nome do personagem"
          onChange={(ev) => mudar({ nome: ev.target.value })}
        />
      </label>
      <label className="ed-campo">
        <span className="lb">{PRONOMES.rotulo} (opcional)</span>
        <input
          value={e.dados.traits.pronouns}
          maxLength={PRONOMES.maximo}
          autoComplete="off"
          placeholder={PRONOMES.exemplo}
          onChange={(ev) => mudarDados({ traits: { pronouns: ev.target.value } })}
        />
      </label>
      <label className="ed-campo">
        <span className="lb">Anotações (opcional)</span>
        <textarea
          rows={3}
          value={e.anotacoes}
          placeholder="Aparência, história, o que mais quiser lembrar. Vai para a aba Anotações."
          onChange={(ev) => mudar({ anotacoes: ev.target.value })}
        />
      </label>
    </Bloco>
  )
}
