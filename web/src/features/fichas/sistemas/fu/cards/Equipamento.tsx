import { useState } from 'react'
import { Escolha, type OpcaoDaEscolha } from '@/components/comum/Escolha'
import { useCampanha } from '@/lib/api/campanhas'
import { CampoDeTexto, CampoNumerico, TextoLongo } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import { EdicaoDoMestre } from '../../../componentes/EdicaoDoMestre'
import { useMudarComoMestre } from '../../../componentes/edicao'
import { BotaoRemover } from '../../../componentes/ListaEditavel'
import { tituloDoTeste } from '../../../rolagens/modo'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import {
  ATRIBUTOS,
  type Atributo,
  type DadosFu,
  type ItemDoInventario,
  type TipoDeItem,
} from '../dados'
import {
  ARMADURAS,
  ARMAS,
  CATEGORIAS_DE_ARMA,
  equipamentoDoCatalogo,
  ESCUDOS,
  NOME_DA_CATEGORIA,
  TIPOS_DE_DANO,
  type EquipamentoDoCatalogo,
} from '../equipamento'
import { exemploDoLivro, podeEncomendar } from '../raros'
import {
  linhaDaQuality,
  NOME_DO_ESPACO,
  NOME_DO_TIPO,
  resumoDoItem,
  sigla,
  sinal,
} from '../resumoDoItem'
import { BotaoArmaPersonalizada, TrocarDeForma } from './ArmaPersonalizada'
import { BotaoEncomendar, BotaoItemRaro } from './ItemRaro'
import { EQUIPAMENTOS, itemDaCriacao, useDaCampanha } from '../homebrew'
import {
  adicionar,
  comprar,
  equipar,
  espacoDoItem,
  comprarItem,
  itemLivre,
  motivoParaNaoComprarItem,
  motivoParaNaoComprar,
  mudarItem,
  opcoesDoEspaco,
  remover,
  valorDaVenda,
  vender,
  ZENIT_MAXIMO,
  type Espaco,
} from '../inventario'
import {
  armasNasMaos,
  ataqueLivreDoVeiculo,
  itemPorId,
  marciaisLiberados,
  numerosDaArma,
  podeEquipar,
  textoDasParcelas,
  type ArmaNaMao,
  beneficiosDaFera,
  escudosEquipados,
  temHeroica,
  duasArmasDeCategoriasDiferentes,
  duasArmasParaAtacar,
} from '../motor'
import { MULTI_DA_POLIPODA } from '../techno/terioformas'
import { useExtrasDoDano } from './ExtrasDoDano'
import { BotoesDeMandarDano, type DanoParaMandar } from './MandarEfeito'
import { efeito as novoEfeito, precisaMirar } from '../efeitosRecebidos'
import { ataqueDaArma, DANO_DO_SEGUNDO_ATAQUE, numerosDoAtaque, parDoAtaque } from '../testes'
import { DANO_DA_INFUSAO, INFUSOES, IP_DA_INFUSAO } from '../acoes'
import { atualDa, perder } from '../regras'
import { REGRA_FU } from '../regrasDaMesa'
import { useRegraDoFu } from '../atlas/useRegras'
import { useFu } from '../useFu'
import { custoEmZenit, PROSPERIDADE_DA_METADE, PROSPERIDADE_DO_DESCANSO } from '../natural/comercio'
import { useModoDeTecnosferas } from '../atlas/useRegras'
import { restringeEquipamento } from '../techno/tecnosferas'
import { nomeDoCodigo, deDano } from '../textos'

// ---------------------------------------------------------------- card Equipamento

/**
 * O povoado atual (a 1 dia de viagem) e a prosperidade dele (Atlas Natural Fantasy, p. 168): com 10 ou
 * mais os custos em zenit da ficha caem à metade; com 15 ou mais, descansar é de graça. O Merchant
 * marca pelos assentamentos dele; os aliados escrevem aqui.
 */
function PovoadoAtual() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [aberto, setAberto] = useState(false)
  const s = dados.settlement
  const ativo = !!s.name.trim() || s.prosperity > 0
  if (!ativo && !aberto)
    return editavel ? (
      <button type="button" className="bj-link self-start" onClick={() => setAberto(true)}>
        + Povoado atual (prosperidade)
      </button>
    ) : null
  const efeito =
    s.prosperity >= PROSPERIDADE_DO_DESCANSO
      ? 'custos em zênites pela metade e descanso de graça (já descontados)'
      : s.prosperity >= PROSPERIDADE_DA_METADE
        ? 'custos em zênites pela metade (já descontados)'
        : 'sem desconto (10+ corta os custos à metade)'
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="lb">Povoado atual</span>
      <CampoDeTexto
        rotulo="Povoado atual"
        valor={s.name}
        maxLength={60}
        aoMudar={(name) => mudarDados({ settlement: { name } })}
      />
      <CampoNumerico
        rotulo="Prosperidade"
        valor={s.prosperity}
        min={0}
        max={9999}
        aoMudar={(prosperity) => mudarDados({ settlement: { prosperity } })}
      />
      <span className="fx-pq">{efeito}</span>
      {editavel && (
        <button
          type="button"
          className="bj-link"
          onClick={() => {
            mudarDados({ settlement: { name: '', prosperity: 0 } })
            setAberto(false)
          }}
        >
          Saiu do povoado
        </button>
      )}
    </div>
  )
}

/** O que está equipado (mãos, armadura, acessório), o zenit e a mochila, com comprar e vender. */
export function Equipamento() {
  const { dados, mestre } = useFu()
  const editavel = useEdicao()
  const mudarZenit = useMudarComoMestre<DadosFu>()
  const principal = itemPorId(dados, dados.equipment.mainHand)
  const duasMaos = !!principal && !!numerosDaArma(principal)?.duasMaos

  return (
    <div className="fu-equip">
      <label className="fu-zenit">
        <span className="lb">Zênites</span>
        <EdicaoDoMestre>
          <CampoNumerico
            className="fx-val num"
            rotulo="Zênites"
            valor={dados.inventory.zenit}
            min={0}
            max={ZENIT_MAXIMO}
            aoMudar={(zenit) => mudarZenit({ inventory: { zenit } })}
          />
        </EdicaoDoMestre>
      </label>
      <PovoadoAtual />
      <Marciais />
      <div className="fu-espacos">
        {(['mainHand', 'offHand', 'armor', 'accessory'] as const).map((espaco) => (
          <Espaco key={espaco} espaco={espaco} ocupada={espaco === 'offHand' && duasMaos} />
        ))}
      </div>
      <span className="lb">Mochila</span>
      {dados.inventory.items.length === 0 ? (
        <p className="fx-pq m-0">Nada na mochila. Compre ou adicione um item abaixo.</p>
      ) : (
        <ul className="fu-mochila">
          {dados.inventory.items.map((item) => (
            <ItemDaMochila key={item.id} item={item} />
          ))}
        </ul>
      )}
      {editavel ? (
        <Adicionar />
      ) : (
        mestre && (
          <div className="fu-adicionar-itens">
            <BotaoItemRaro comoMestre />
          </div>
        )
      )}
    </div>
  )
}

const MARCIAIS = [
  ['armor', 'Armadura'],
  ['shields', 'Escudo'],
  ['melee', 'Corpo a corpo'],
  ['ranged', 'À distância'],
] as const

/** "Pode equipar" da ficha oficial: os itens marciais que as classes liberam (só leitura). */
export function Marciais() {
  const { dados } = useFu()
  const liberados = marciaisLiberados(dados)
  return (
    <div className="fu-marciais" title="Itens marciais que as classes liberam">
      <span className="lb">Pode equipar (marciais)</span>
      {MARCIAIS.map(([tipo, rotulo]) => (
        <span key={tipo} className="fu-marcial" data-sim={liberados.has(tipo) || undefined}>
          {liberados.has(tipo) ? '✓' : '–'} {rotulo}
        </span>
      ))}
    </div>
  )
}

export function Espaco({ espaco, ocupada }: { espaco: Espaco; ocupada: boolean }) {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const modo = useModoDeTecnosferas()
  const atual = itemPorId(dados, dados.equipment[espaco])
  const mao = espaco === 'mainHand' || espaco === 'offHand'
  const vazio = mao ? 'Ataque desarmado' : 'Nenhum'
  const opcoes: OpcaoDaEscolha[] = opcoesDoEspaco(dados, espaco, restringeEquipamento(modo)).map(
    ({ item, motivo }) => ({
      valor: item.id,
      rotulo: item.name || NOME_DO_TIPO[item.kind],
      detalhe: motivo ?? undefined,
      desligada: !!motivo,
    }),
  )
  return (
    <div className="fu-espaco">
      <span className="lb">{NOME_DO_ESPACO[espaco]}</span>
      {ocupada ? (
        <span className="fx-pq">Ocupada pela arma de duas mãos</span>
      ) : editavel ? (
        <Escolha
          rotulo={NOME_DO_ESPACO[espaco]}
          formato="lista"
          compacta
          vazia={vazio}
          valor={atual?.id ?? ''}
          opcoes={opcoes}
          aoMudar={(id) => mudarDados((d) => equipar(d, espaco, id || null))}
        />
      ) : (
        <b>{atual?.name || vazio}</b>
      )}
      {atual && !podeEquipar(dados, atual) && (
        <span className="fx-pq fu-aviso-pq">Marcial sem a classe: não vale (só carrega).</span>
      )}
    </div>
  )
}

function ItemDaMochila({ item }: { item: ItemDoInventario }) {
  const { dados, mudarDados } = useFu()
  const compraLiberada = useRegraDoFu(REGRA_FU.buyFeatures)
  const editavel = useEdicao()
  const [editando, setEditando] = useState(false)
  const catalogo = equipamentoDoCatalogo(item.catalog)
  const espaco = espacoDoItem(dados, item.id)
  const mudar = (m: Partial<ItemDoInventario>) => mudarDados((d) => mudarItem(d, item.id, m))
  const resumo = resumoDoItem(item)
  const quality = linhaDaQuality(item)
  const exemplo = exemploDoLivro(item.rare?.example)
  return (
    <li className="fu-item">
      <div className="fx-row fu-item-topo">
        {editavel ? (
          <CampoDeTexto
            className="fu-item-nome"
            rotulo="Nome do item"
            placeholder={NOME_DO_TIPO[item.kind]}
            valor={item.name}
            maxLength={80}
            aoMudar={(name) => mudar({ name })}
          />
        ) : (
          <b className="fu-item-nome">{item.name || NOME_DO_TIPO[item.kind]}</b>
        )}
        {catalogo && (
          <DicaInfo
            texto={`${catalogo.nome} (livro básico). ${catalogo.nota ?? ''} Custo ${catalogo.custo} zênites. O nome pode mudar para combinar com o personagem.`}
          />
        )}
        {item.rare && (
          <DicaInfo
            texto={`Item raro${exemplo ? `: ${exemplo.nome} (livro básico, p. 270–287)` : ''}. Valor ${item.cost} zênites.${quality ? ` Característica: ${quality}` : ''}`}
          />
        )}
        {item.rare && <span className="fu-raro">Raro</span>}
        {espaco && <span className="fu-equipado">{NOME_DO_ESPACO[espaco]}</span>}
        {editavel && (
          <>
            {item.cost > 0 && (
              <button
                type="button"
                className="fu-botao"
                title={`Vender por metade do preço (${valorDaVenda(item)} zênites)`}
                onClick={() => mudarDados((d) => vender(d, item.id))}
              >
                Vender +{valorDaVenda(item)}
              </button>
            )}
            <BotaoRemover
              nome={item.name || 'item'}
              onClick={() => mudarDados((d) => remover(d, item.id))}
            />
          </>
        )}
      </div>
      {resumo && <span className="fx-pq">{resumo}</span>}
      {quality && <span className="fx-pq fu-quality">Característica · {quality}</span>}
      {!item.catalog && editavel && (
        <button
          type="button"
          className="bj-link fu-item-editar"
          onClick={() => setEditando((e) => !e)}
        >
          {editando ? 'Fechar os números' : 'Editar os números'}
        </button>
      )}
      {!item.catalog && editando && <NumerosDoItemLivre item={item} mudar={mudar} />}
      {editavel && item.custom?.pair && <TrocarDeForma item={item} />}
      {editavel && compraLiberada && podeEncomendar(item) && <BotaoEncomendar item={item} />}
      {editavel ? (
        <TextoLongo
          className="fu-item-notas"
          rotulo="Anotações do item"
          placeholder="Anotações (o que o item faz)"
          valor={item.notes}
          maxLength={1000}
          aoMudar={(notes) => mudar({ notes })}
        />
      ) : (
        item.notes && <span className="fx-pq">{item.notes}</span>
      )}
    </li>
  )
}

const OPCOES_DE_ATRIBUTO = ATRIBUTOS.map((a) => ({ valor: a, rotulo: sigla(a) }))

/** Os números do item livre, escritos à mão (arma, armadura, escudo ou acessório). */
function NumerosDoItemLivre({
  item,
  mudar,
}: {
  item: ItemDoInventario
  mudar: (m: Partial<ItemDoInventario>) => void
}) {
  const s = item.stats
  const mudarNumeros = (m: Partial<ItemDoInventario['stats']>) => mudar({ stats: { ...s, ...m } })
  const numero = (rotulo: string, valor: number, aoMudar: (v: number) => void, min = -99) => (
    <label className="fu-num">
      <span className="lb">{rotulo}</span>
      <CampoNumerico
        className="num"
        rotulo={rotulo}
        valor={valor}
        min={min}
        max={999}
        aoMudar={aoMudar}
      />
    </label>
  )
  const marcar = (rotulo: string, valor: boolean, aoMudar: (v: boolean) => void) => (
    <label className="fu-marcar">
      <input type="checkbox" checked={valor} onChange={(e) => aoMudar(e.target.checked)} />
      {rotulo}
    </label>
  )
  return (
    <div className="fu-livre">
      {numero('Custo', item.cost, (cost) => mudar({ cost }), 0)}
      {item.kind === 'weapon' && (
        <>
          <div className="fu-num">
            <span className="lb">Categoria</span>
            <Escolha
              rotulo="Categoria da arma"
              formato="lista"
              compacta
              valor={s.category ?? ''}
              placeholder="Categoria…"
              opcoes={CATEGORIAS_DE_ARMA.map((c) => ({ valor: c, rotulo: NOME_DA_CATEGORIA[c] }))}
              aoMudar={(c) => mudarNumeros({ category: (c || null) as typeof s.category })}
            />
          </div>
          {[0, 1].map((i) => (
            <div key={i} className="fu-num">
              <span className="lb">{i === 0 ? 'Precisão' : '+'}</span>
              <Escolha
                rotulo={`Atributo ${i + 1} da Precisão`}
                formato="botoes"
                compacta
                valor={s.accuracy[i]}
                opcoes={OPCOES_DE_ATRIBUTO}
                aoMudar={(a) => {
                  if (!a) return
                  const accuracy: [Atributo, Atributo] = [...s.accuracy]
                  accuracy[i] = a as Atributo
                  mudarNumeros({ accuracy })
                }}
              />
            </div>
          ))}
          {numero('Bônus na Precisão', s.accuracyBonus, (accuracyBonus) =>
            mudarNumeros({ accuracyBonus }),
          )}
          {numero('Dano (RA + n)', s.damage, (damage) => mudarNumeros({ damage }))}
          <div className="fu-num">
            <span className="lb">Tipo de dano</span>
            <Escolha
              rotulo="Tipo de dano"
              formato="lista"
              compacta
              valor={s.damageType}
              opcoes={TIPOS_DE_DANO.map((t) => ({ valor: t, rotulo: nomeDoCodigo(t) }))}
              aoMudar={(t) => t && mudarNumeros({ damageType: t as typeof s.damageType })}
            />
          </div>
          {marcar('Duas mãos', s.twoHanded, (twoHanded) => mudarNumeros({ twoHanded }))}
          {marcar('À distância', s.ranged, (ranged) => mudarNumeros({ ranged }))}
        </>
      )}
      {item.kind === 'armor' && (
        <>
          {marcar('Defesa fixa', s.defenseFixed != null, (v) =>
            mudarNumeros({ defenseFixed: v ? 10 : null }),
          )}
          {s.defenseFixed != null
            ? numero('Defesa', s.defenseFixed, (defenseFixed) => mudarNumeros({ defenseFixed }), 0)
            : numero('Defesa (DES +)', s.defense, (defense) => mudarNumeros({ defense }))}
          {numero('Def. Mágica (AST +)', s.magicDefense, (magicDefense) =>
            mudarNumeros({ magicDefense }),
          )}
        </>
      )}
      {(item.kind === 'shield' || item.kind === 'accessory') && (
        <>
          {numero('Defesa +', s.defense, (defense) => mudarNumeros({ defense }))}
          {numero('Def. Mágica +', s.magicDefense, (magicDefense) =>
            mudarNumeros({ magicDefense }),
          )}
        </>
      )}
      {(item.kind === 'armor' || item.kind === 'shield' || item.kind === 'accessory') &&
        numero('Iniciativa', s.initiative, (initiative) => mudarNumeros({ initiative }))}
      {item.kind !== 'accessory' &&
        item.kind !== 'other' &&
        marcar('Marcial', s.martial, (martial) => mudarNumeros({ martial }))}
    </div>
  )
}

const GRUPOS: [string, EquipamentoDoCatalogo[]][] = [
  ['Armas', ARMAS],
  ['Armaduras', ARMADURAS],
  ['Escudos', ESCUDOS],
]

const LIVRE = 'livre:'

/** Comprar (desconta o zenit) ou adicionar sem custo (loot, presente, item livre). */
function Adicionar() {
  const { dados, mudarDados } = useFu()
  // Talking Beast com o benefício "armas personalizadas" equipa mesmo sem a regra da mesa (Natural, p. 124).
  const armasPersonalizadas =
    useRegraDoFu(REGRA_FU.customWeapons) || beneficiosDaFera(dados).includes('weapons')
  const daCampanha = useDaCampanha(...EQUIPAMENTOS)
  const opcoesDeCompra: OpcaoDaEscolha[] = [
    ...daCampanha.criacoes.map((c, i) => {
      const item = itemDaCriacao(c)
      const motivo = motivoParaNaoComprarItem(dados, item)
      return {
        ...daCampanha.opcoes[i],
        detalhe: motivo ?? `${custoEmZenit(dados, item.cost)} z`,
        desligada: !!motivo,
      }
    }),
    ...GRUPOS.flatMap(([grupo, itens]) =>
      itens
        .filter((e) => e.custo > 0)
        .map((e) => {
          const motivo = motivoParaNaoComprar(dados, e)
          return {
            valor: e.id,
            rotulo: e.nome,
            grupo,
            detalhe: motivo ?? `${custoEmZenit(dados, e.custo)} z`,
            desligada: !!motivo,
          }
        }),
    ),
  ]
  const opcoesSemCusto: OpcaoDaEscolha[] = [
    ...daCampanha.opcoes,
    ...GRUPOS.flatMap(([grupo, itens]) =>
      itens.map((e) => ({ valor: e.id, rotulo: e.nome, grupo })),
    ),
    ...(['weapon', 'armor', 'shield', 'accessory', 'other'] as const).map((k) => ({
      valor: `${LIVRE}${k}`,
      rotulo: `${NOME_DO_TIPO[k]} livre (nome e números à mão)`,
      grupo: 'Item livre',
    })),
  ]
  return (
    <div className="fu-adicionar-itens">
      <Escolha
        rotulo="Comprar do livro"
        acao
        compacta
        placeholder="Comprar…"
        valor=""
        opcoes={opcoesDeCompra}
        aoMudar={(id) => {
          const c = daCampanha.achar(id)
          if (c) {
            const item = itemDaCriacao(c)
            mudarDados((d) => (motivoParaNaoComprarItem(d, item) ? {} : comprarItem(d, item)))
            return
          }
          const e = equipamentoDoCatalogo(id)
          if (e) mudarDados((d) => (motivoParaNaoComprar(d, e) ? {} : comprar(d, e)))
        }}
      />
      <Escolha
        rotulo="Adicionar sem custo"
        acao
        compacta
        placeholder="Adicionar sem custo…"
        valor=""
        opcoes={opcoesSemCusto}
        aoMudar={(id) => {
          if (daCampanha.adicionar(id)) return
          if (id.startsWith(LIVRE)) {
            const kind = id.slice(LIVRE.length) as TipoDeItem
            mudarDados((d) => adicionar(d, itemLivre(kind)))
            return
          }
          const e = equipamentoDoCatalogo(id)
          if (e) mudarDados((d) => adicionar(d, e))
        }}
      />
      <BotaoItemRaro />
      {armasPersonalizadas && <BotaoArmaPersonalizada />}
    </div>
  )
}

// ---------------------------------------------------------------- card Ataques

/**
 * Atacar com as armas das mãos (livro, p. 68): o Accuracy Check contra a Defense de um alvo do
 * conflito (o mestre cadastra na bandeja; escondida, o servidor compara) ou digitada; sem Defense, a
 * rolagem mostra o resultado e o dano, e o mestre compara.
 */
export function Ataques() {
  const { dados, ficha, mudarDados } = useFu()
  const { podeRolar, rolar, modo, extras } = useRolarNaFicha()
  const alvos = useCampanha(ficha.campaignId).data?.tray?.targets ?? []
  const [alvo, setAlvo] = useState('')
  const [defesa, setDefesa] = useState('')
  const alvoValido = alvos.some((a) => a.id === alvo) ? alvo : ''
  const digitada = (() => {
    const n = Number.parseInt(defesa, 10)
    return n >= 1 && n <= 99 ? n : undefined
  })()
  const livre = ataqueLivreDoVeiculo(dados)
  const armas = [...armasNasMaos(dados), ...(livre ? [livre] : [])]

  // Infusions (Gadgets, p. 210): ao atingir, 2 IP; +5 de dano e o dano muda de tipo (Vampiro: só o efeito).
  const [idDaInfusao, setInfusao] = useState('')
  const infusoes = INFUSOES.filter((x) => x.degrau <= dados.gadgets.infusions)
  const infusao =
    atualDa(dados, 'ip') >= IP_DA_INFUSAO ? infusoes.find((x) => x.id === idDaInfusao) : undefined
  const extrasDoDano = useExtrasDoDano()
  const atacar = async (a: ArmaNaMao) => {
    const r = await rolar(
      ataqueDaArma(dados, a, {
        ...(alvoValido ? { alvo: alvoValido } : { dl: digitada }),
        extra: (infusao?.tipo ? DANO_DA_INFUSAO : 0) + extrasDoDano.extra,
        tipo: extrasDoDano.tipo ?? infusao?.tipo ?? undefined,
      }),
    )
    if (!r) return
    setDefesa('')
    setAvisoDoDom(extrasDoDano.depois(r.check?.passed !== false))
    // Efeitos automáticos (passo D): acertou um alvo ligado a uma ficha, o dano pode ir para ela.
    const alvoLigado = alvos.find((x) => x.id === r.check?.attackTarget?.id)
    const w = r.check?.weapon
    setDanos(
      alvoLigado?.characterId && r.check?.passed && w && w.total > 0
        ? [
            {
              fichaId: alvoLigado.characterId,
              nome: alvoLigado.name,
              efeito: novoEfeito(ficha.name, `Ataque com ${w.name}`, {
                hp: -w.total,
                damageType: w.untyped ? null : w.damageType,
                ...(w.untyped ? { note: 'Dano sem tipo: as afinidades não contam.' } : {}),
              }),
            },
          ]
        : [],
    )
    if (infusao && r.check?.passed !== false) {
      mudarDados((d) => perder(d, 'ip', IP_DA_INFUSAO))
      setAvisoDaInfusao(
        `${infusao.nome} (−${IP_DA_INFUSAO} PI)${infusao.tipo ? `: +${DANO_DA_INFUSAO} de dano ${deDano(infusao.tipo)}` : ''}.${infusao.nota ? ` ${infusao.nota}` : ''}`,
      )
      setInfusao('')
    }
  }
  const [avisoDaInfusao, setAvisoDaInfusao] = useState('')
  const [avisoDoDom, setAvisoDoDom] = useState('')
  const [danos, setDanos] = useState<DanoParaMandar[]>([])
  const polipoda = dados.mutant.active.includes('polypoda')

  // Ataque com duas armas (p. 69): os dois ataques com HR 0 no dano; com Ambidextrous e categorias
  // diferentes, o segundo causa +5 (p. 237).
  const duas = duasArmasParaAtacar(dados)
  const maisCinco = duas && duasArmasDeCategoriasDiferentes(dados) ? DANO_DO_SEGUNDO_ATAQUE : 0
  const atacarComAsDuas = async () => {
    if (!duas) return
    const alvoOuDl = alvoValido ? { alvo: alvoValido } : { dl: digitada }
    const r = await rolar(ataqueDaArma(dados, duas[0], { ...alvoOuDl, duasArmas: true }))
    if (!r) return
    await rolar(ataqueDaArma(dados, duas[1], { ...alvoOuDl, duasArmas: true, extra: maisCinco }))
    setDefesa('')
  }

  return (
    <div className="fu-ataques">
      {podeRolar && (
        <div className="fu-alvo">
          <span className="lb">Alvo</span>
          {alvos.length > 0 && (
            <Escolha
              rotulo="Alvo do ataque"
              compacta
              vazia="Digitar a Defesa"
              valor={alvoValido}
              opcoes={alvos.map((a) => ({
                valor: a.id,
                rotulo: a.name,
                detalhe:
                  a.defense != null
                    ? `Defesa ${a.defense}${a.magicDefense != null ? ` · Def. Mágica ${a.magicDefense}` : ''}`
                    : 'Defesa escondida',
              }))}
              aoMudar={setAlvo}
            />
          )}
          {!alvoValido && (
            <input
              className="fu-dl-num num"
              inputMode="numeric"
              aria-label="Defesa do alvo (opcional)"
              placeholder="Defesa (opcional)"
              maxLength={2}
              value={defesa}
              onChange={(e) => setDefesa(e.target.value.replace(/\D/g, '').replace(/^0+/, ''))}
            />
          )}
        </div>
      )}
      {podeRolar && infusoes.length > 0 && (
        <div className="fx-row">
          <Escolha
            rotulo="Infusão do próximo ataque"
            compacta
            vazia="Sem infusão"
            valor={idDaInfusao}
            opcoes={infusoes.map((x) => ({
              valor: x.id,
              rotulo: x.nome,
              detalhe: x.tipo ? `+${DANO_DA_INFUSAO} de dano ${deDano(x.tipo)}` : x.nota,
            }))}
            aoMudar={setInfusao}
          />
          <span className="fx-pq">
            {atualDa(dados, 'ip') < IP_DA_INFUSAO
              ? `Falta PI (${IP_DA_INFUSAO}).`
              : `Os ${IP_DA_INFUSAO} PI saem só se acertar.`}
          </span>
        </div>
      )}
      {avisoDaInfusao && <p className="fx-pq m-0">{avisoDaInfusao}</p>}
      {precisaMirar(dados).length > 0 && (
        <p className="fx-pq m-0" role="note">
          Provocado: precisa mirar {precisaMirar(dados).join(' e ')} nos ataques e feitiços.
        </p>
      )}
      {podeRolar && extrasDoDano.controles}
      {avisoDoDom && <p className="fx-pq m-0">{avisoDoDom}</p>}
      <BotoesDeMandarDano lista={danos} />
      <ul className="fu-armas">
        {armas.map((a) => {
          const n = numerosDoAtaque(dados, a)
          const [x, y] = parDoAtaque(dados, a)
          const teste = ataqueDaArma(dados, a)
          const precisao = textoDasParcelas(n.precisao)
          const dano = textoDasParcelas(n.dano)
          return (
            <li key={`${a.mao}-${a.item?.id ?? 'desarmado'}`} className="fu-arma">
              <span className="fu-arma-nome">
                <b>{a.nome}</b>
                <span className="fx-pq">{a.nota ?? NOME_DO_ESPACO[a.mao]}</span>
              </span>
              <span className="num" title={precisao ? `Precisão: ${precisao}` : 'Precisão'}>
                {sigla(x)} + {sigla(y)}
                {n.bonusDePrecisao ? ` ${sinal(n.bonusDePrecisao)}` : ''}
              </span>
              <span className="num" title={dano ? `Dano: RA · ${dano}` : 'Dano: RA'}>
                RA{n.n ? ` ${n.n > 0 ? '+' : '−'} ${Math.abs(n.n)}` : ''}{' '}
                {nomeDoCodigo(n.tipoDeDano)}
              </span>
              {polipoda && !a.item && (
                <span className="fx-pq fu-arma-quality">
                  Multi ({MULTI_DA_POLIPODA}), pela Polípoda.
                </span>
              )}
              {(n.magica || (a.item && linhaDaQuality(a.item))) && (
                <span className="fx-pq fu-arma-quality">
                  {n.magica ? 'Mira a Defesa Mágica. ' : ''}
                  {a.item && !n.magica ? linhaDaQuality(a.item) : ''}
                </span>
              )}
              {podeRolar && (
                <button
                  type="button"
                  className="fu-botao fu-rolar"
                  title={tituloDoTeste(teste, modo, extras)}
                  onClick={() => void atacar(a)}
                >
                  Atacar
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {duas && podeRolar && (
        <div className="fu-arma">
          <span className="fu-arma-nome">
            <b>Duas armas</b>
            <span className="fx-pq">
              {duas[0].nome} e {duas[1].nome}: dois ataques, a RA conta 0 no dano dos dois e nenhum
              tem multi; não vale no ataque livre
              {maisCinco ? ' · Ambidestria: +5 de dano no segundo' : ''}.
            </span>
          </span>
          <button
            type="button"
            className="fu-botao fu-rolar"
            onClick={() => void atacarComAsDuas()}
          >
            Atacar com as duas
          </button>
        </div>
      )}
      {temHeroica(dados, 'valiant-strike') > 0 && escudosEquipados(dados).length > 0 && (
        <span className="fx-pq">
          Golpe Valente: com Quebra-Ossos num só alvo, desafie a criatura até o fim do seu próximo
          turno; ela inclui você nos ataques e feitiços ofensivos, e uma vez por turno o dano de um
          ataque livre seu com arma corpo a corpo de uma mão (ou arma personalizada espada ou adaga)
          causa +5 nela (some à mão).
        </span>
      )}
      {maisCinco > 0 && (
        <span className="fx-pq">
          Ambidestria: o segundo ataque de cada turno causa +5 de dano (some à mão se não for pelo
          botão Atacar com as duas).
        </span>
      )}
      <span className="fx-pq">
        Acerta com resultado igual ou maior que a Defesa (a Defesa Mágica, com arma Mágica). Sucesso
        crítico sempre acerta; falha crítica sempre erra.
      </span>
    </div>
  )
}
