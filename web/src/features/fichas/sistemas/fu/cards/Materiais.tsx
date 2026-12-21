import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import { BotaoRemover } from '../../../componentes/ListaEditavel'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import {
  avisoDoValor,
  comprarMaterial,
  destruirItem,
  DESCRITOR_ELEMENTAL,
  materialVazio,
  motivoParaNaoCriar,
  nomeSugerido,
  NATUREZA_ANIMAL,
  OUTRA_NATUREZA,
  OUTROS_DESCRITORES,
  palavraDaTabela,
  tabelaDoGerador,
  somarMaterial,
  tetoParaCriar,
  valorDaVendaDoMaterial,
  venderMaterial,
  VALOR_MAXIMO,
  VALOR_MINIMO,
  zenit,
  type ResultadoDoGerador,
} from '../natural/materiais'
import { useRegraDoFu } from '../atlas/useRegras'
import { REGRA_FU } from '../regrasDaMesa'
import { useFu } from '../useFu'
import { custoEmZenit } from '../natural/comercio'
import { EstoqueEPedidosDoMestre } from './EstoqueDoMestre'
import { Fabricacao } from './Fabricacao'

function Botao({
  children,
  onClick,
  desligado,
  titulo,
}: {
  children: string
  onClick: () => void
  desligado?: boolean
  titulo?: string
}) {
  return (
    <button
      type="button"
      className="fu-botao"
      disabled={desligado}
      title={titulo}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

const Titulo = ({ children, dica }: { children: string; dica: string }) => (
  <h4 className="fu-heroicas-titulo">
    {children}
    <DicaInfo texto={dica} />
  </h4>
)

/** Os materiais da ficha: valor por unidade, quantidade, nota; comprar, vender, tirar. */
function MateriaisDaFicha() {
  const { dados, mudarDados, mestre, naCriacao } = useFu()
  const editavel = useEdicao()
  const [nome, setNome] = useState('')
  const [valor, setValor] = useState(VALOR_MINIMO)
  const [qty, setQty] = useState(1)
  const [aviso, setAviso] = useState('')
  const aplicar = (r: ReturnType<typeof somarMaterial>, texto: string) => {
    if (typeof r === 'string') return setAviso(r)
    mudarDados(() => r)
    setAviso(texto)
  }
  const novo = { name: nome.trim() || 'Material', value: valor, qty, note: '' }
  const aviso1 = avisoDoValor(valor)

  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="Materiais são itens de uso único, de 500 a 3.000 zênites cada. Compre pelo valor cheio, venda por metade, e use o valor total em projetos e na fabricação de itens raros (a sobra se perde).">
        Materiais da ficha
      </Titulo>
      {dados.materials.length === 0 && <p className="fx-pq m-0">Nenhum material ainda.</p>}
      <ul className="fu-skills">
        {dados.materials.map((m) => {
          const fora = avisoDoValor(m.value)
          return (
            <li key={m.id} className="fu-skill flex-wrap">
              <CampoDeTexto
                className="fu-skill-livre"
                rotulo="Nome do material"
                valor={m.name}
                maxLength={80}
                aoMudar={(name) =>
                  mudarDados((d) => ({
                    materials: d.materials.map((x) => (x.id === m.id ? { ...x, name } : x)),
                  }))
                }
              />
              <label className="fu-num">
                <span className="lb">Valor (z)</span>
                <CampoNumerico
                  className="num"
                  rotulo={`Valor de ${m.name || 'material'}`}
                  valor={m.value}
                  min={0}
                  max={99999999}
                  aoMudar={(value) =>
                    mudarDados((d) => ({
                      materials: d.materials.map((x) => (x.id === m.id ? { ...x, value } : x)),
                    }))
                  }
                />
              </label>
              <label className="fu-num">
                <span className="lb">Qtd.</span>
                <CampoNumerico
                  className="num"
                  rotulo={`Quantidade de ${m.name || 'material'}`}
                  valor={m.qty}
                  min={1}
                  max={999}
                  aoMudar={(q) =>
                    mudarDados((d) => ({
                      materials: d.materials.map((x) => (x.id === m.id ? { ...x, qty: q } : x)),
                    }))
                  }
                />
              </label>
              {editavel && (
                <Botao
                  titulo={`Vender 1 por ${zenit(valorDaVendaDoMaterial(m, 1))} (metade do valor)`}
                  onClick={() => aplicar(venderMaterial(dados, m.id, 1), `Vendeu 1× ${m.name}.`)}
                >
                  Vender 1
                </Botao>
              )}
              <BotaoRemover
                nome={m.name || 'material'}
                onClick={() =>
                  mudarDados((d) => ({ materials: d.materials.filter((x) => x.id !== m.id) }))
                }
              />
              {fora && <span className="fx-pq basis-full">{fora}</span>}
              {m.note && <span className="fx-pq basis-full">{m.note}</span>}
            </li>
          )
        })}
      </ul>
      {editavel && !naCriacao && !mestre && (
        <div className="flex flex-col gap-1">
          <div className="fx-row">
            <CampoDeTexto
              rotulo="Nome do novo material"
              placeholder="Nome do material"
              valor={nome}
              maxLength={80}
              aoMudar={setNome}
            />
            <label className="fu-num">
              <span className="lb">Valor (z)</span>
              <CampoNumerico
                className="num"
                rotulo="Valor do novo material"
                valor={valor}
                min={0}
                max={99999999}
                aoMudar={setValor}
              />
            </label>
            <label className="fu-num">
              <span className="lb">Qtd.</span>
              <CampoNumerico
                className="num"
                rotulo="Quantidade do novo material"
                valor={qty}
                min={1}
                max={999}
                aoMudar={setQty}
              />
            </label>
          </div>
          {aviso1 && <span className="fx-pq">{aviso1}</span>}
          <div className="fu-conflito-bt">
            <Botao
              titulo="Recebido do mestre, achado ou ganho: soma sem custo"
              onClick={() => {
                const r = somarMaterial(dados, novo)
                aplicar(r, `Recebeu ${qty}× ${novo.name}.`)
                if (typeof r !== 'string') setNome('')
              }}
            >
              Adicionar sem custo
            </Botao>
            <Botao
              desligado={custoEmZenit(dados, valor * qty) > dados.inventory.zenit}
              titulo={`Compra pelo valor cheio: ${zenit(valor * qty)}`}
              onClick={() => {
                const r = comprarMaterial(dados, novo)
                aplicar(r, `Comprou ${qty}× ${novo.name} por ${zenit(valor * qty)}.`)
                if (typeof r !== 'string') setNome('')
              }}
            >
              {`Comprar (${zenit(valor * qty)})`}
            </Botao>
          </div>
        </div>
      )}
      {aviso && (
        <p className="fu-uso m-0" role="status">
          {aviso}
        </p>
      )}
    </div>
  )
}

/** Materiais de outras regras: destruir um item e receber material; criar material (teto nível × 30 z). */
function OutrasFontes() {
  const { dados, mudarDados } = useFu()
  const [item, setItem] = useState('')
  const [nome, setNome] = useState('')
  const [valor, setValor] = useState(VALOR_MINIMO)
  const [aviso, setAviso] = useState('')
  const alvo = dados.inventory.items.find((i) => i.id === item)
  const motivo = motivoParaNaoCriar(dados, valor)
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="Algumas regras dão material: destruir um item rende um material de valor igual ao custo dele; 'Criar material' cria um material de até nível × 30 zênites. Os Pontos de Comércio do Mercador não são controlados aqui.">
        Destruir item e criar material
      </Titulo>
      <div className="fx-row">
        <Escolha
          rotulo="Item a destruir"
          formato="lista"
          compacta
          placeholder="Item a destruir…"
          valor={item}
          opcoes={dados.inventory.items.map((i) => ({
            valor: i.id,
            rotulo: i.name || 'Item sem nome',
            detalhe: `${i.cost} z`,
          }))}
          aoMudar={setItem}
        />
        <Botao
          desligado={!alvo}
          titulo={alvo ? `Vira um material de ${zenit(alvo.cost)}` : 'Escolha o item'}
          onClick={() => {
            const r = destruirItem(dados, item)
            if (typeof r === 'string') return setAviso(r)
            mudarDados(() => r)
            setAviso(
              `${alvo?.name || 'Item'} destruído: recebeu um material de ${zenit(alvo?.cost ?? 0)}.`,
            )
            setItem('')
          }}
        >
          Destruir item e receber material
        </Botao>
      </div>
      {alvo && avisoDoValor(alvo.cost) && <span className="fx-pq">{avisoDoValor(alvo.cost)}</span>}
      <div className="fx-row">
        <CampoDeTexto
          rotulo="Nome do material criado"
          placeholder="Nome do material criado"
          valor={nome}
          maxLength={80}
          aoMudar={setNome}
        />
        <label className="fu-num">
          <span className="lb">Valor (até {zenit(tetoParaCriar(dados))})</span>
          <CampoNumerico
            className="num"
            rotulo="Valor do material criado"
            valor={valor}
            min={0}
            max={99999999}
            aoMudar={setValor}
          />
        </label>
        <Botao
          desligado={!!motivo}
          titulo={motivo ?? 'Cria 1 unidade'}
          onClick={() => {
            const r = somarMaterial(dados, {
              name: nome.trim() || 'Material criado',
              value: valor,
              qty: 1,
              note: 'Criado.',
            })
            if (typeof r === 'string') return setAviso(r)
            mudarDados(() => r)
            setAviso(`Material criado (${zenit(valor)}).`)
            setNome('')
          }}
        >
          Criar material
        </Botao>
      </div>
      {motivo && <span className="fx-pq">{motivo}</span>}
      {aviso && (
        <p className="fu-uso m-0" role="status">
          {aviso}
        </p>
      )}
    </div>
  )
}

/**
 * O gerador de Materiais: escolhe a tabela da natureza, a do descritor elemental e a do outro descritor (ou nenhum);
 * o servidor rola cada tabela (entra no histórico) e o nome é sugerido. O valor é digitado. Aberto a jogador e mestre.
 */
function GeradorDeMateriais() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const { rolar, podeRolar } = useRolarNaFicha()
  const [natureza, setNatureza] = useState('animal:mammal')
  const [elemental, setElemental] = useState('fire')
  const [outro, setOutro] = useState('protection')
  const [resultado, setResultado] = useState<ResultadoDoGerador | null>(null)
  const [nome, setNome] = useState('')
  const [valor, setValor] = useState(VALOR_MINIMO)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState('')

  const rolarTabela = async (label: string, lados: number) => {
    const r = await rolar({
      categoria: 'other',
      key: 'materiais',
      label,
      formula: `1d${lados}`,
      usaD20: false,
    })
    return r ? (r.total ?? null) : null
  }
  const [grupoDaNatureza, idDaNatureza] = natureza.split(':')
  const tabelaDaNatureza = tabelaDoGerador(
    grupoDaNatureza === 'animal' ? NATUREZA_ANIMAL : OUTRA_NATUREZA,
    idDaNatureza,
  )
  const tabelaElemental = elemental ? tabelaDoGerador(DESCRITOR_ELEMENTAL, elemental) : null
  const tabelaOutra = outro ? tabelaDoGerador(OUTROS_DESCRITORES, outro) : null
  const gerar = async () => {
    setOcupado(true)
    try {
      const t1 = tabelaDaNatureza
      const d1 = await rolarTabela(`Material: ${t1.nome}`, t1.itens.length)
      if (d1 == null) return
      const d2 = tabelaElemental
        ? await rolarTabela(
            `Material: descritor ${tabelaElemental.nome}`,
            tabelaElemental.itens.length,
          )
        : null
      if (tabelaElemental && d2 == null) return
      const d3 = tabelaOutra
        ? await rolarTabela(`Material: descritor ${tabelaOutra.nome}`, tabelaOutra.itens.length)
        : null
      if (tabelaOutra && d3 == null) return
      const r: ResultadoDoGerador = {
        natureza: palavraDaTabela(t1.itens, d1),
        elemental:
          d2 == null || !tabelaElemental ? null : palavraDaTabela(tabelaElemental.itens, d2),
        outro: d3 == null || !tabelaOutra ? null : palavraDaTabela(tabelaOutra.itens, d3),
      }
      setResultado(r)
      setNome(nomeSugerido(r))
      setAviso('')
    } finally {
      setOcupado(false)
    }
  }
  const aviso1 = avisoDoValor(valor)

  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="Sorteia as palavras do material nas tabelas do Atlas Natural Fantasy (pp. 78–81): a natureza pela forma do corpo ou pelo tipo (d10, d8 ou d12), o descritor elemental pelo elemento (d6) e o outro descritor pela função (d10). O servidor rola e a rolagem entra no histórico; o valor você digita.">
        Gerador de Materiais
      </Titulo>
      <Escolha
        rotulo="Natureza do material"
        formato="lista"
        compacta
        valor={natureza}
        opcoes={[
          ...NATUREZA_ANIMAL.map((t) => ({
            valor: `animal:${t.id}`,
            rotulo: t.nome,
            grupo: 'Natureza animal',
            detalhe: `d${t.itens.length}`,
          })),
          ...OUTRA_NATUREZA.map((t) => ({
            valor: `other:${t.id}`,
            rotulo: t.nome,
            grupo: 'Outra natureza',
            detalhe: `d${t.itens.length}`,
          })),
        ]}
        aoMudar={(v) => v && setNatureza(v)}
      />
      <Escolha
        rotulo="Descritor elemental"
        formato="lista"
        compacta
        vazia="Sem descritor elemental"
        valor={elemental}
        opcoes={DESCRITOR_ELEMENTAL.map((t) => ({ valor: t.id, rotulo: t.nome, detalhe: 'd6' }))}
        aoMudar={setElemental}
      />
      <Escolha
        rotulo="Outro descritor"
        formato="lista"
        compacta
        vazia="Sem outro descritor"
        valor={outro}
        opcoes={OUTROS_DESCRITORES.map((t) => ({ valor: t.id, rotulo: t.nome, detalhe: 'd10' }))}
        aoMudar={setOutro}
      />
      <div className="fu-conflito-bt">
        <Botao
          desligado={!podeRolar || ocupado}
          titulo={
            podeRolar ? 'Rola as tabelas no servidor' : 'Só quem pode rolar com esta ficha gera'
          }
          onClick={() => void gerar()}
        >
          Gerar material
        </Botao>
      </div>
      {resultado && (
        <>
          <p className="fx-pq m-0">
            {resultado.natureza}
            {resultado.elemental && ` · ${resultado.elemental}`}
            {resultado.outro && ` · ${resultado.outro}`}
          </p>
          <div className="fx-row">
            <CampoDeTexto
              rotulo="Nome do material gerado"
              valor={nome}
              maxLength={80}
              aoMudar={setNome}
            />
            <label className="fu-num">
              <span className="lb">Valor (z)</span>
              <CampoNumerico
                className="num"
                rotulo="Valor do material gerado"
                valor={valor}
                min={0}
                max={99999999}
                aoMudar={setValor}
              />
            </label>
            {editavel && dados.kind !== 'npc' && (
              <Botao
                onClick={() => {
                  const r = somarMaterial(dados, {
                    ...materialVazio(),
                    name: nome.trim() || 'Material',
                    value: valor,
                  })
                  if (typeof r === 'string') return setAviso(r)
                  mudarDados(() => r)
                  setAviso(`${nome.trim() || 'Material'} entrou na ficha.`)
                  setResultado(null)
                }}
              >
                Pôr na ficha
              </Botao>
            )}
          </div>
          {aviso1 && <span className="fx-pq">{aviso1}</span>}
        </>
      )}
      {aviso && (
        <p className="fu-uso m-0" role="status">
          {aviso}
        </p>
      )}
    </div>
  )
}

/**
 * Materiais e fabricação (Atlas Natural Fantasy, regra opcional "fu.materials"): materiais da ficha, gerador, destruir
 * item e criar material, a fabricação de itens raros (pedido que o mestre aprova) e, para o mestre, o estoque da
 * campanha e os pedidos. Materiais são só de personagens de jogadores (NPC não usa).
 */
export function Materiais() {
  const { dados, mestre, naCriacao, ficha } = useFu()
  const editavel = useEdicao()
  const regra = useRegraDoFu(REGRA_FU.materials)
  const npc = dados.kind === 'npc'
  if (!regra)
    return (
      <p className="fx-pq m-0">
        Materiais e fabricação são uma regra opcional do Atlas Natural Fantasy. O mestre liga em
        Regras da mesa.
      </p>
    )
  const nota = `Valor de cada material: ${zenit(VALOR_MINIMO)} a ${zenit(VALOR_MAXIMO)}.`
  return (
    <div className="flex flex-col gap-3">
      {npc ? (
        <p className="fx-pq m-0">
          Materiais são só dos personagens dos jogadores.{' '}
          {mestre ? 'Aqui você cuida do estoque e dos pedidos.' : ''}
        </p>
      ) : (
        <>
          <p className="fx-pq m-0">{nota}</p>
          <MateriaisDaFicha />
          {editavel && !naCriacao && <OutrasFontes />}
          {editavel && !naCriacao && <Fabricacao />}
        </>
      )}
      {!naCriacao && <GeradorDeMateriais />}
      {mestre && <EstoqueEPedidosDoMestre fichaDoJogador={!npc && !editavel ? ficha.id : null} />}
    </div>
  )
}
