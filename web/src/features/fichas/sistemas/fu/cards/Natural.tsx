import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover } from '../../../componentes/ListaEditavel'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import {
  ATRIBUTOS,
  MANANCIAIS,
  SABORES,
  SECOES_DA_GERMINACAO,
  type Atributo,
  type Manancial,
  type Sabor,
} from '../dados'
import { slTotal, temHeroica } from '../motor'
import {
  efeitosDaSemente,
  SEMENTES,
  sementeDoCatalogo,
  type ContextoDaSemente,
} from '../natural/magissementes'
import { plantadaNoJardim } from '../natural/jardim'
import {
  ATRIBUTOS_DA_IGUARIA,
  chaveDaCombinacao,
  COMBINACOES,
  comboDaFicha,
  efeitoDaCasa,
  efeitoDeIguaria,
  efeitoRepetido,
  EFEITOS_DA_CASA,
  EFEITOS_DE_IGUARIA,
  efeitosDaIguaria,
  aplicarIguaria,
  faltaEscolher,
  limiteDeIngredientes,
  nomeDaCombinacao,
  NOME_DO_SABOR,
  OPCOES_DA_ESCOLHA,
  saborDoD6,
} from '../natural/iguarias'
import {
  ATRIBUTO_DO_MANANCIAL,
  custoDaInvocacao,
  invocacoesLiberadas,
  manaciaisAbertos,
  NOME_DO_MANANCIAL,
  NOME_DO_TIPO_DE_INVOCACAO,
} from '../natural/invocacoes'
import { efeitosLiberados, ganhoDoDescanso, maximoDePontos } from '../natural/comercio'
import { atualDa, perder } from '../regras'
import { NOME_DO_ATRIBUTO } from '../textos'
import { useFu } from '../useFu'
import { darIguaria, useAliadosDeAcampamento } from '@/lib/api/fichas'
import { mensagemDoErro } from '../natural/pedidos'
import { nomeDoCodigo } from '../textos'
import { temDosagemPrecisa } from '../regras'
import { custoEmZenit } from '../natural/comercio'

const CUSTO_DE_PLANTAR = 20
const PRECO_ALEATORIO = 10
const PRECO_ESCOLHIDO = 20

/** Dados rolados no servidor (entram no histórico). null = não rolou. */
function useDados() {
  const { rolar, podeRolar } = useRolarNaFicha()
  const rolarFormula = async (label: string, formula: string) => {
    const r = await rolar({ categoria: 'other', key: 'natural', label, formula, usaD20: false })
    return r ? r.total : null
  }
  return {
    podeRolar,
    d6: (label: string) => rolarFormula(label, '1d6'),
    d12: (label: string) => rolarFormula(label, '1d12'),
  }
}

const Titulo = ({ children, dica }: { children: string; dica?: string }) => (
  <h4 className="fu-heroicas-titulo">
    {children}
    {dica && <DicaInfo texto={dica} />}
  </h4>
)

const Botao = ({
  children,
  onClick,
  desligado,
  titulo,
}: {
  children: string
  onClick: () => void
  desligado?: boolean
  titulo?: string
}) => (
  <button type="button" className="fu-botao" disabled={desligado} title={titulo} onClick={onClick}>
    {children}
  </button>
)

// ---------------------------------------------------------------- Floralist: jardim

function Jardim() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState('')
  const np = slTotal(dados, 'chloromancy')
  const plantada = plantadaNoJardim(dados)
  const conhecidas = dados.garden.known
  if (np === 0 && conhecidas.length === 0 && !plantada) return null
  const contexto: ContextoDaSemente = { np, nivel: dados.level }
  const efeitos = plantada ? efeitosDaSemente(plantada.semente, plantada.secoes) : []

  const plantar = (id: string) => {
    if (atualDa(dados, 'mp') < CUSTO_DE_PLANTAR) return setAviso(`Falta PM (${CUSTO_DE_PLANTAR}).`)
    mudarDados((d) => ({
      ...perder(d, 'mp', CUSTO_DE_PLANTAR),
      garden: { planted: id, clock: 0, thumbUsed: false, greaterUsed: false },
    }))
    setAviso(`Plantou ${sementeDoCatalogo(id)?.nome}: −${CUSTO_DE_PLANTAR} PM.`)
  }
  const fimDoTurno = () => {
    const novo = Math.min(SECOES_DA_GERMINACAO, dados.garden.clock + 1)
    mudarDados({ garden: { clock: novo, thumbUsed: false, greaterUsed: false } })
    const s = plantada?.semente
    const efs = s ? efeitosDaSemente(s, novo).filter((e) => e.fimDoTurno) : []
    setAviso(
      efs.length
        ? `Fim do turno (${novo} seç.): ${efs.map((e) => e.texto(contexto)).join(' ')}`
        : '',
    )
  }
  const ajustar = (n: number) =>
    mudarDados({
      garden: {
        clock: Math.max(0, Math.min(SECOES_DA_GERMINACAO, dados.garden.clock + n)),
        thumbUsed: true,
      },
    })
  const remover = () => {
    mudarDados({ garden: { planted: null, clock: 0 } })
    const tree = slTotal(dados, 'tree-of-life')
    setAviso(
      tree
        ? `Árvore da Vida: uma criatura em crise recupera ${5 + tree * 5} PV.`
        : 'Magissemente removida.',
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="Cloromancia: a magissemente plantada no jardim e o Relógio de Germinação (4 seções). Plantar custa 20 PM e uma ação; a magissemente sai ao fim da cena.">
        Jardim (Floralista)
      </Titulo>
      <p className="fx-pq m-0">
        Conhece {conhecidas.length} de {np} magissementes.
      </p>
      <ul className="fu-skills">
        {conhecidas.map((id) => {
          const s = sementeDoCatalogo(id)
          return (
            <li key={id} className="fu-skill">
              <span className="fu-skill-nome">
                {s?.nome ?? id}
                {s && <DicaInfo texto={s.frase} />}
              </span>
              {editavel && (
                <>
                  <Botao desligado={!!plantada} onClick={() => plantar(id)}>
                    {`Plantar (${CUSTO_DE_PLANTAR} PM)`}
                  </Botao>
                  <BotaoRemover
                    nome={s?.nome ?? id}
                    onClick={() =>
                      mudarDados((d) => ({
                        garden: { known: d.garden.known.filter((x) => x !== id) },
                      }))
                    }
                  />
                </>
              )}
            </li>
          )
        })}
      </ul>
      {editavel && (
        <Escolha
          rotulo="Aprender magissemente"
          acao
          compacta
          placeholder="Aprender magissemente…"
          valor=""
          opcoes={SEMENTES.map((s) => ({
            valor: s.id,
            rotulo: s.nome,
            desligada: conhecidas.includes(s.id),
            detalhe: conhecidas.includes(s.id) ? 'já conhece' : undefined,
          }))}
          aoMudar={(v) => mudarDados((d) => ({ garden: { known: [...d.garden.known, v] } }))}
        />
      )}
      {plantada && (
        <div className="flex flex-col gap-1">
          <b>
            {plantada.semente.nome} · {plantada.secoes} / {SECOES_DA_GERMINACAO}
          </b>
          {efeitos.map((e, i) => (
            <p key={i} className="fx-pq m-0">
              {e.fimDoTurno ? 'No fim do turno: ' : ''}
              {e.texto(contexto)}
            </p>
          ))}
          {editavel && (
            <div className="fu-conflito-bt">
              <Botao desligado={plantada.secoes >= SECOES_DA_GERMINACAO} onClick={fimDoTurno}>
                Fim do turno (+1 seção)
              </Botao>
              {temHeroica(dados, 'green-thumb') && (
                <>
                  <Botao desligado={dados.garden.thumbUsed} onClick={() => ajustar(1)}>
                    Dedo Verde +1
                  </Botao>
                  <Botao desligado={dados.garden.thumbUsed} onClick={() => ajustar(-1)}>
                    Dedo Verde −1
                  </Botao>
                </>
              )}
              <Botao onClick={remover}>Remover</Botao>
            </div>
          )}
        </div>
      )}
      {aviso && <p className="fx-pq m-0">{aviso}</p>}
    </div>
  )
}

// ---------------------------------------------------------------- Gourmet: receitas

function Receitas() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const { podeRolar, d6, d12 } = useDados()
  const [nome, setNome] = useState('')
  const [escolhidos, setEscolhidos] = useState<string[]>([])
  const [resultado, setResultado] = useState('')
  const [alvo, setAlvo] = useState('eu')
  const { ficha, naCriacao } = useFu()
  const nivelDeCooking = slTotal(dados, 'cooking')
  const aliados = useAliadosDeAcampamento(
    ficha.campaignId,
    editavel && !naCriacao && nivelDeCooking > 0,
  )
  const ingredientes = dados.recipes.ingredients
  if (nivelDeCooking === 0 && ingredientes.length === 0) return null
  const limite = limiteDeIngredientes(nivelDeCooking)

  const adicionar = (name: string, flavor: Sabor | null) =>
    mudarDados((d) => ({
      recipes: { ingredients: [...d.recipes.ingredients, { id: novoId(), name, flavor }] },
    }))
  const sortear = async () => {
    const v = await d6('Sabor do ingrediente')
    if (v == null) return false
    const sabor = saborDoD6(v)
    adicionar(nome.trim() || 'Ingrediente', sabor)
    setNome('')
    setResultado(
      sabor
        ? `d6 = ${v}: sabor ${NOME_DO_SABOR[sabor]}.`
        : `d6 = ${v}: sabor à sua escolha (troque na lista).`,
    )
    return true
  }
  const comprar = async (aleatorio: boolean) => {
    const preco = custoEmZenit(dados, aleatorio ? PRECO_ALEATORIO : PRECO_ESCOLHIDO)
    if (dados.inventory.zenit < preco) return setResultado(`Faltam zênites (${preco}).`)
    if (aleatorio && !(await sortear())) return
    if (!aleatorio) adicionar(nome.trim() || 'Ingrediente', null)
    mudarDados((d) => ({ inventory: { zenit: d.inventory.zenit - preco } }))
  }
  const mudarIngrediente = (id: string, m: { name?: string; flavor?: Sabor | null }) =>
    mudarDados((d) => ({
      recipes: {
        ingredients: d.recipes.ingredients.map((x) => (x.id === id ? { ...x, ...m } : x)),
      },
    }))
  const guardarCombo = (chave: string, effect: number, option: string) =>
    mudarDados((d) => ({
      recipes: {
        combos: [
          ...d.recipes.combos.filter((c) => c.key !== chave),
          { id: comboDaFicha(d, chave)?.id ?? novoId(), key: chave, effect, option },
        ],
      },
    }))
  const descobrir = async (chave: string) => {
    const v = await d12(`Efeito: ${nomeDaCombinacao(chave)}`)
    if (v == null) return
    guardarCombo(chave, v, '')
    setResultado(`d12 = ${v}. Escolha a opção, se o efeito pedir.`)
  }

  const maximo = temHeroica(dados, 'all-you-can-eat') && !dados.recipes.rodizioUsed ? 4 : 3
  const sel = ingredientes.filter((i) => escolhidos.includes(i.id))
  const sabores = sel.map((i) => i.flavor).filter((f): f is Sabor => !!f)
  const combos = [
    ...new Set(sabores.flatMap((a, i) => sabores.slice(i + 1).map((b) => chaveDaCombinacao(a, b)))),
  ]
  const preparo = efeitosDaIguaria(dados, combos, dados.level)
  const valido = sel.length >= 2 && sel.length <= maximo && sabores.length === sel.length

  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="Culinária: cada ingrediente tem um sabor; a combinação de dois sabores tem um efeito (d12), descoberto na primeira vez e igual para sempre. Uma iguaria usa 2 ou 3 ingredientes.">
        Receitas (Gourmet)
      </Titulo>
      <p className="fx-pq m-0">
        Ingredientes: {ingredientes.length} / {limite}
      </p>
      <ul className="fu-skills">
        {ingredientes.map((i) => (
          <li key={i.id} className="fu-skill">
            <input
              type="checkbox"
              aria-label={`Usar ${i.name || 'ingrediente'} na iguaria`}
              checked={escolhidos.includes(i.id)}
              onChange={(e) =>
                setEscolhidos((s) =>
                  e.target.checked ? [...s, i.id] : s.filter((x) => x !== i.id),
                )
              }
            />
            <CampoDeTexto
              className="fu-skill-livre"
              rotulo="Nome do ingrediente"
              valor={i.name}
              maxLength={40}
              aoMudar={(name) => mudarIngrediente(i.id, { name })}
            />
            <Escolha
              rotulo="Sabor"
              formato="lista"
              compacta
              placeholder="Sabor…"
              valor={i.flavor ?? ''}
              opcoes={SABORES.map((s) => ({ valor: s, rotulo: NOME_DO_SABOR[s] }))}
              aoMudar={(f) => mudarIngrediente(i.id, { flavor: (f || null) as Sabor | null })}
            />
            {editavel && (
              <BotaoRemover
                nome={i.name || 'ingrediente'}
                onClick={() =>
                  mudarDados((d) => ({
                    recipes: { ingredients: d.recipes.ingredients.filter((x) => x.id !== i.id) },
                  }))
                }
              />
            )}
          </li>
        ))}
      </ul>
      {editavel && (
        <div className="flex flex-col gap-1">
          <CampoDeTexto
            rotulo="Nome do novo ingrediente"
            placeholder="Nome do novo ingrediente"
            valor={nome}
            maxLength={40}
            aoMudar={setNome}
          />
          <div className="fu-conflito-bt">
            {podeRolar && (
              <Botao
                desligado={ingredientes.length >= limite}
                onClick={() => void sortear()}
                titulo="Rola o d6 do sabor no servidor (6 = sabor à escolha)"
              >
                Receber (rola o sabor)
              </Botao>
            )}
            <Escolha
              rotulo="Receber com o sabor escolhido"
              acao
              compacta
              placeholder="Receber com o sabor…"
              valor=""
              opcoes={SABORES.map((s) => ({ valor: s, rotulo: NOME_DO_SABOR[s] }))}
              aoMudar={(s) => {
                adicionar(nome.trim() || 'Ingrediente', s as Sabor)
                setNome('')
              }}
            />
            {podeRolar && (
              <Botao desligado={ingredientes.length >= limite} onClick={() => void comprar(true)}>
                {`Comprar (${PRECO_ALEATORIO} z, sabor sorteado)`}
              </Botao>
            )}
            <Botao desligado={ingredientes.length >= limite} onClick={() => void comprar(false)}>
              {`Comprar (${PRECO_ESCOLHIDO} z, sabor à escolha)`}
            </Botao>
          </div>
        </div>
      )}
      {resultado && <p className="fx-pq m-0">{resultado}</p>}

      <Titulo dica="As 15 combinações de dois sabores. O efeito é o do d12; o livro pede efeitos diferentes em cada combinação. Efeitos de 5 a 12 só valem em conflito.">
        Combinações
      </Titulo>
      <ul className="fu-skills">
        {COMBINACOES.map((chave) => {
          const c = comboDaFicha(dados, chave)
          const e = c && efeitoDeIguaria(c.effect)
          return (
            <li key={chave} className="fu-skill flex-wrap">
              <span className="fu-skill-nome">{nomeDaCombinacao(chave)}</span>
              {c && e ? (
                <>
                  <span className="fx-pq">
                    d12 = {c.effect}: {e.texto(c.option, dados.level)}
                  </span>
                  {editavel && e.escolha && (
                    <Escolha
                      rotulo="Opção do efeito"
                      formato="lista"
                      compacta
                      placeholder="Opção…"
                      valor={c.option}
                      opcoes={(e.escolha === 'atributo'
                        ? ATRIBUTOS_DA_IGUARIA
                        : OPCOES_DA_ESCOLHA[e.escolha]
                      ).map((o) => ({ valor: o, rotulo: nomeDoCodigo(o) }))}
                      aoMudar={(o) => guardarCombo(chave, c.effect, o)}
                    />
                  )}
                  {faltaEscolher(c.effect, c.option) && (
                    <span className="fx-pq fu-aviso-pq">falta escolher</span>
                  )}
                  {efeitoRepetido(dados, chave, c.effect, c.option) && (
                    <span className="fx-pq fu-aviso-pq">igual a outra combinação</span>
                  )}
                </>
              ) : (
                editavel && (
                  <>
                    {podeRolar && (
                      <Botao onClick={() => void descobrir(chave)}>Descobrir (d12)</Botao>
                    )}
                    <Escolha
                      rotulo="Efeito digitado"
                      acao
                      compacta
                      placeholder="Digitar o d12…"
                      valor=""
                      opcoes={EFEITOS_DE_IGUARIA.map((x) => ({
                        valor: String(x.id),
                        rotulo: `d12 = ${x.id}`,
                      }))}
                      aoMudar={(v) => guardarCombo(chave, Number(v), '')}
                    />
                  </>
                )
              )}
            </li>
          )
        })}
      </ul>

      <Titulo dica="Marque 2 ou 3 ingredientes na lista (4, uma vez por cena, com Rodízio). A iguaria junta o efeito de cada combinação de sabores; só um efeito 5 e só um efeito 12.">
        Preparar iguaria
      </Titulo>
      {valido ? (
        <div className="flex flex-col gap-1">
          {preparo.faltam.length > 0 && (
            <p className="fx-pq m-0">
              Descubra antes: {preparo.faltam.map((c) => nomeDaCombinacao(c)).join(', ')}.
            </p>
          )}
          {preparo.efeitos.map((e) => (
            <p key={e.chave} className="fx-pq m-0">
              <b>{nomeDaCombinacao(e.chave)}:</b> {e.texto}
              {e.soEmConflito ? ' (só em conflito)' : ''}
            </p>
          ))}
          {preparo.excedentes.length > 0 && (
            <p className="fx-pq m-0">
              Ficam de fora (só um efeito 5 e um efeito 12):{' '}
              {preparo.excedentes.map((e) => nomeDaCombinacao(e.chave)).join(', ')}.
            </p>
          )}
          {editavel && (
            <Escolha
              rotulo="Quem recebe a iguaria"
              formato="lista"
              valor={alvo}
              opcoes={[
                { valor: 'eu', rotulo: 'Você', detalhe: 'aplica na sua ficha' },
                ...(aliados.data ?? []).map((a) => ({
                  valor: a.fichaId,
                  rotulo: `Você e ${a.nome}`,
                  detalhe: `vai também para a ficha de ${a.donoNome}`,
                })),
                {
                  valor: 'inimigos',
                  rotulo: 'Inimigos (ataque livre sem dano)',
                  detalhe: 'aplique nos inimigos atingidos à mão',
                },
              ]}
              aoMudar={setAlvo}
            />
          )}
          {editavel && (
            <Botao
              onClick={async () => {
                const efeitos = preparo.efeitos.map((e) => ({
                  effect: e.combo.effect,
                  option: e.combo.option,
                }))
                const acima = temDosagemPrecisa(dados)
                const aliado = (aliados.data ?? []).find((a) => a.fichaId === alvo)
                let aviso = ''
                if (aliado) {
                  try {
                    await darIguaria(aliado.fichaId, {
                      from: ficha.name.slice(0, 60) || 'Gourmet',
                      level: dados.level,
                      overMax: acima,
                      effects: efeitos,
                    })
                    aviso = ` ${aliado.nome} recebeu a iguaria na ficha.`
                  } catch (e) {
                    return setResultado(mensagemDoErro(e, 'Não deu para mandar a iguaria.'))
                  }
                }
                mudarDados((d) => ({
                  ...(alvo === 'inimigos' ? {} : aplicarIguaria(d, efeitos, d.level, acima)),
                  recipes: {
                    ingredients: d.recipes.ingredients.filter((i) => !escolhidos.includes(i.id)),
                    ...(sel.length === 4 ? { rodizioUsed: true } : {}),
                  },
                }))
                setResultado(
                  alvo === 'inimigos'
                    ? 'Iguaria preparada: aplique os efeitos nos inimigos atingidos.'
                    : `Iguaria preparada e aplicada em você (cura e condições; o resto vale no conflito).${aviso}`,
                )
                setEscolhidos([])
              }}
            >
              {`Preparar (gasta ${sel.length} ingredientes)`}
            </Botao>
          )}
        </div>
      ) : (
        <p className="fx-pq m-0">Marque de 2 a {maximo} ingredientes, todos com sabor.</p>
      )}
      {temHeroica(dados, 'house-specialty') && <EspecialidadeDaCasa />}
    </div>
  )
}

function EspecialidadeDaCasa() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const casa = dados.recipes.house
  return (
    <div className="flex flex-col gap-1">
      <Titulo dica="Especialidade da Casa: uma iguaria única com três efeitos à escolha, entre os da lista.">
        Especialidade da Casa
      </Titulo>
      {casa.effects.map((id) => (
        <p key={id} className="fx-pq m-0">
          {efeitoDaCasa(id)?.texto(casa.options, dados.level) ?? id}
        </p>
      ))}
      {editavel && casa.effects.length < 3 && (
        <Escolha
          rotulo="Efeito da Especialidade"
          acao
          compacta
          placeholder="Escolher efeito…"
          valor=""
          opcoes={EFEITOS_DA_CASA.map((e) => ({
            valor: e.id,
            rotulo: e.texto('', 5).slice(0, 60),
            desligada: casa.effects.includes(e.id),
          }))}
          aoMudar={(id) =>
            mudarDados((d) => ({
              recipes: { house: { effects: [...d.recipes.house.effects, id] } },
            }))
          }
        />
      )}
      {editavel && casa.effects.length > 0 && (
        <div className="fu-conflito-bt">
          <Escolha
            rotulo="Luz ou trevas"
            formato="botoes"
            compacta
            valor={casa.options}
            opcoes={[
              { valor: 'light', rotulo: 'luz' },
              { valor: 'dark', rotulo: 'trevas' },
            ]}
            aoMudar={(v) => mudarDados({ recipes: { house: { options: v } } })}
          />
          <Botao onClick={() => mudarDados({ recipes: { house: { effects: [], options: '' } } })}>
            Limpar
          </Botao>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Invoker: invocações

function Invocacao() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState('')
  const [extras, setExtras] = useState(0)
  const [daTerra, setDaTerra] = useState<Atributo>('mig')
  const np = slTotal(dados, 'invocation')
  if (np === 0) return null
  const npExpandir = slTotal(dados, 'expand-wellspring')
  const npConectadas = slTotal(dados, 'connected-invocations')
  const interior = !!temHeroica(dados, 'inner-wellspring')
  const liberadas = invocacoesLiberadas(np, manaciaisAbertos(dados, interior))
  const springs = dados.invoker.springs
  const opcoes = MANANCIAIS.map((m) => ({ valor: m, rotulo: NOME_DO_MANANCIAL[m] }))
  const extra = Math.min(extras, npConectadas)
  const custo = custoDaInvocacao(extra)
  const trocar = (i: number, v: string) => {
    const lista = [springs[0] ?? '', springs[1] ?? '']
    lista[i] = v
    mudarDados({ invoker: { springs: lista.filter(Boolean) } })
  }
  // Power of the Five Wellsprings: depois de invocar, um atributo conta um tamanho maior (terra, à escolha).
  const cincoMananciais = !!temHeroica(dados, 'power-of-the-five-wellsprings')
  const invocar = (nome: string, texto: string, manancial: Manancial) => {
    if (atualDa(dados, 'mp') < custo) return setAviso(`Falta PM (${custo}).`)
    const boost = cincoMananciais ? (ATRIBUTO_DO_MANANCIAL[manancial] ?? daTerra) : null
    mudarDados((d) => ({ ...perder(d, 'mp', custo), ...(boost ? { invoker: { boost } } : {}) }))
    setAviso(
      `${nome} (−${custo} PM${extra ? `, ${extra + 1} alvos` : ''}): ${texto}` +
        (boost
          ? ` Cinco Mananciais: seu ${NOME_DO_ATRIBUTO[boost].sigla} conta um tamanho maior até o fim da cena (em conflito); um aliado que você vê também conta um atributo um tamanho maior (aplicado à mão na ficha dele).`
          : ''),
    )
  }
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="Invocação: uma ação e 5 PM, com um dos dois mananciais da cena. NP 1: explosão; NP 2: + praga; NP 3: todas. Nível 20: +5 de dano e +10 de cura ou PM; nível 40: +10 e +20.">
        Invocações (Invocador)
      </Titulo>
      <div className="fx-row">
        {[0, 1].map((i) => (
          <Escolha
            key={i}
            rotulo={`Manancial ${i + 1} da cena`}
            formato="lista"
            compacta
            placeholder={`Manancial ${i + 1}…`}
            valor={springs[i] ?? ''}
            opcoes={opcoes}
            aoMudar={(v) => trocar(i, v)}
          />
        ))}
        {interior && (
          <Escolha
            rotulo="Manancial Interior"
            formato="lista"
            compacta
            placeholder="Manancial Interior…"
            valor={dados.invoker.inner ?? ''}
            opcoes={opcoes}
            aoMudar={(v) => mudarDados({ invoker: { inner: v || null } })}
          />
        )}
      </div>
      {cincoMananciais && (
        <div className="fx-row">
          <span className="lb">Cinco Mananciais, terra:</span>
          <Escolha
            rotulo="Atributo da terra (Poder dos Cinco Mananciais)"
            formato="botoes"
            compacta
            valor={daTerra}
            opcoes={ATRIBUTOS.map((a) => ({ valor: a, rotulo: NOME_DO_ATRIBUTO[a].sigla }))}
            aoMudar={(v) => v && setDaTerra(v as Atributo)}
          />
          {dados.invoker.boost && (
            <span className="fx-pq">
              Agora: {NOME_DO_ATRIBUTO[dados.invoker.boost].sigla} um tamanho maior.{' '}
              {editavel && (
                <Botao onClick={() => mudarDados({ invoker: { boost: null } })}>Encerrar</Botao>
              )}
            </span>
          )}
        </div>
      )}
      {npConectadas > 0 && (
        <label className="fx-row">
          <span className="lb">Alvos extras (10 PM cada, até {npConectadas})</span>
          <CampoNumerico
            rotulo="Alvos extras da invocação"
            valor={extra}
            min={0}
            max={npConectadas}
            aoMudar={setExtras}
          />
        </label>
      )}
      {liberadas.length === 0 && (
        <p className="fx-pq m-0">Marque os mananciais da cena para ver as invocações.</p>
      )}
      <ul className="fu-skills">
        {liberadas.map((i) => {
          const texto = i.texto({ nivel: dados.level, npExpandir })
          return (
            <li key={i.id} className="fu-skill flex-wrap">
              <span className="fu-skill-nome">
                {i.nome}
                <DicaInfo texto={`${NOME_DO_TIPO_DE_INVOCACAO[i.tipo]}: ${texto}`} />
              </span>
              <span className="fx-pq">{texto}</span>
              {editavel && (
                <Botao
                  onClick={() => invocar(i.nome, texto, i.manancial)}
                >{`Invocar (${custo} PM)`}</Botao>
              )}
            </li>
          )
        })}
      </ul>
      {aviso && <p className="fx-pq m-0">{aviso}</p>}
    </div>
  )
}

// ---------------------------------------------------------------- Merchant: comércio

function Comercio() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const np = slTotal(dados, 'winds-of-commerce')
  const npTesouro = slTotal(dados, 'true-treasure')
  const assentamentos = dados.commerce.settlements
  if (np === 0 && dados.commerce.points === 0 && assentamentos.length === 0) return null
  const max = maximoDePontos(np)
  const pontos = dados.commerce.points
  const mudar = (n: number) => mudarDados({ commerce: { points: Math.max(0, Math.min(max, n)) } })
  const mudarAssentamento = (i: number, m: { name?: string; prosperity?: number }) =>
    mudarDados((d) => ({
      commerce: {
        settlements: d.commerce.settlements.map((x, j) => (j === i ? { ...x, ...m } : x)),
      },
    }))
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="Ventos do Comércio: começa com 2 Pontos de Comércio e nunca passa de NP + 3. Descansar onde há comércio dá NP + 1. Com 2 pontos, numa cena sem conflito, cria um item raro ou material (até nível × 30 z) ou um NPC local.">
        Comércio (Mercador)
      </Titulo>
      <div className="fx-row">
        <span className="lb">Pontos de Comércio</span>
        <b className="num">
          {pontos} / {max}
        </b>
      </div>
      {editavel && (
        <div className="fu-conflito-bt">
          <Botao onClick={() => mudar(pontos - 1)}>−1</Botao>
          <Botao onClick={() => mudar(pontos + 1)}>+1</Botao>
          <Botao desligado={pontos < 2} onClick={() => mudar(pontos - 2)}>
            Gastar 2 (item ou NPC)
          </Botao>
          <Botao onClick={() => mudar(pontos + ganhoDoDescanso(np))}>
            {`Descanso com comércio (+${ganhoDoDescanso(np)})`}
          </Botao>
          {npTesouro > 0 && (
            <Botao
              desligado={dados.commerce.trueTreasureUsed}
              onClick={() => {
                mudar(pontos + ganhoDoDescanso(np))
                mudarDados({ commerce: { trueTreasureUsed: true } })
              }}
            >
              {`Verdadeiro Tesouro (+${np + 1})`}
            </Botao>
          )}
          {dados.commerce.trueTreasureUsed && (
            <Botao onClick={() => mudarDados({ commerce: { trueTreasureUsed: false } })}>
              Nova sessão
            </Botao>
          )}
        </div>
      )}
      {(temHeroica(dados, 'for-a-better-future') || assentamentos.length > 0) && (
        <>
          <Titulo dica="Por um Futuro Melhor: ao receber 2 ou mais pontos, pode receber só 1 e somar o NP em Ventos do Comércio + o NP em Verdadeiro Tesouro à prosperidade de um assentamento a 1 dia de viagem.">
            Assentamentos
          </Titulo>
          <ul className="fu-skills">
            {assentamentos.map((s, i) => (
              <li key={i} className="fu-skill flex-wrap">
                <CampoDeTexto
                  className="fu-skill-livre"
                  rotulo="Nome do assentamento"
                  valor={s.name}
                  maxLength={60}
                  aoMudar={(name) => mudarAssentamento(i, { name })}
                />
                <CampoNumerico
                  rotulo="Prosperidade"
                  valor={s.prosperity}
                  min={0}
                  max={9999}
                  aoMudar={(prosperity) => mudarAssentamento(i, { prosperity })}
                />
                {editavel && (
                  <BotaoRemover
                    nome={s.name || 'assentamento'}
                    onClick={() =>
                      mudarDados((d) => ({
                        commerce: { settlements: d.commerce.settlements.filter((_, j) => j !== i) },
                      }))
                    }
                  />
                )}
                {editavel && (
                  <Botao
                    desligado={
                      dados.settlement.name === s.name &&
                      dados.settlement.prosperity === s.prosperity
                    }
                    onClick={() =>
                      mudarDados({ settlement: { name: s.name, prosperity: s.prosperity } })
                    }
                  >
                    Estamos aqui
                  </Botao>
                )}
                {efeitosLiberados(s.prosperity).map((e) => (
                  <span key={e.a} className="fx-pq w-full">
                    {e.a}+: {e.texto}
                  </span>
                ))}
              </li>
            ))}
          </ul>
          {editavel && (
            <button
              type="button"
              className="fx-add fx-add-item"
              onClick={() =>
                mudarDados((d) => ({
                  commerce: {
                    settlements: [
                      ...d.commerce.settlements,
                      { id: novoId(), name: '', prosperity: 0 },
                    ],
                  },
                }))
              }
            >
              + Adicionar assentamento
            </button>
          )}
        </>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- o card

/** O card das classes do Atlas Natural Fantasy. */
export function Natural() {
  const { dados } = useFu()
  const algo =
    slTotal(dados, 'chloromancy') > 0 ||
    dados.garden.known.length > 0 ||
    slTotal(dados, 'cooking') > 0 ||
    dados.recipes.ingredients.length > 0 ||
    slTotal(dados, 'invocation') > 0 ||
    slTotal(dados, 'winds-of-commerce') > 0 ||
    dados.commerce.points > 0
  return (
    <div className="flex flex-col gap-3">
      {!algo && (
        <p className="fx-pq m-0">
          Do Atlas Natural Fantasy. O Jardim do Floralista, as Receitas do Gourmet, as Invocações do
          Invocador e o Comércio do Mercador aparecem aqui quando a ficha tem a classe.
        </p>
      )}
      <Jardim />
      <Receitas />
      <Invocacao />
      <Comercio />
    </div>
  )
}
