import { useContext, useState } from 'react'
import { avisar } from '@/lib/avisos'
import {
  aprovarFabricacao,
  apagarMaterial,
  criarMaterial,
  darMaterial,
  editarMaterial,
  recolherMaterial,
  recusarFabricacao,
  useEstoqueDeMateriais,
  usePedidosDeFabricacao,
  type MaterialDoEstoque,
} from '@/lib/api/materiais'
import { ContextoDaFicha } from '../../../contexto'
import { CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { BotaoRemover } from '../../../componentes/ListaEditavel'
import { avisoDoValor, VALOR_MINIMO, zenit } from '../natural/materiais'
import { mensagemDoErro, nomeDoArtesao, rotuloDoStatus } from '../natural/pedidos'
import { useFu } from '../useFu'

function UmMaterialDoEstoque({
  m,
  campanhaId,
  fichaDoJogador,
}: {
  m: MaterialDoEstoque
  campanhaId: string
  fichaDoJogador: string | null
}) {
  const [qtd, setQtd] = useState(1)
  const [ocupado, setOcupado] = useState(false)
  const executar = async (acao: () => Promise<unknown>, falha: string) => {
    setOcupado(true)
    try {
      await acao()
    } catch (e) {
      avisar(mensagemDoErro(e, falha), 'erro')
    } finally {
      setOcupado(false)
    }
  }
  const fora = avisoDoValor(m.unitValue)
  return (
    <li className="fu-skill flex-wrap">
      <CampoDeTexto
        className="fu-skill-livre"
        rotulo="Nome do material do estoque"
        valor={m.name}
        maxLength={80}
        aoMudar={(name) =>
          void executar(
            () =>
              editarMaterial(campanhaId, m.id, {
                name,
                unitValue: m.unitValue,
                quantity: m.quantity,
                note: m.note,
              }),
            'Não deu para salvar o material.',
          )
        }
      />
      <label className="fu-num">
        <span className="lb">Valor (z)</span>
        <CampoNumerico
          className="num"
          rotulo={`Valor de ${m.name}`}
          valor={m.unitValue}
          min={0}
          max={99999999}
          aoMudar={(unitValue) =>
            void executar(
              () =>
                editarMaterial(campanhaId, m.id, {
                  name: m.name,
                  unitValue,
                  quantity: m.quantity,
                  note: m.note,
                }),
              'Não deu para salvar o material.',
            )
          }
        />
      </label>
      <label className="fu-num">
        <span className="lb">Qtd.</span>
        <CampoNumerico
          className="num"
          rotulo={`Quantidade de ${m.name}`}
          valor={m.quantity}
          min={0}
          max={999}
          aoMudar={(quantity) =>
            void executar(
              () =>
                editarMaterial(campanhaId, m.id, {
                  name: m.name,
                  unitValue: m.unitValue,
                  quantity,
                  note: m.note,
                }),
              'Não deu para salvar o material.',
            )
          }
        />
      </label>
      {fichaDoJogador && (
        <>
          <CampoNumerico
            className="num"
            rotulo="Unidades a entregar"
            valor={qtd}
            min={1}
            max={999}
            aoMudar={setQtd}
          />
          <button
            type="button"
            className="fu-botao"
            disabled={ocupado || qtd > m.quantity}
            title="Passa unidades do estoque para a ficha aberta"
            onClick={() =>
              void executar(
                () => darMaterial(campanhaId, m.id, fichaDoJogador, qtd),
                'Não deu para entregar.',
              )
            }
          >
            Dar à ficha
          </button>
        </>
      )}
      <BotaoRemover
        nome={m.name}
        onClick={() =>
          void executar(() => apagarMaterial(campanhaId, m.id), 'Não deu para apagar o material.')
        }
      />
      {fora && <span className="fx-pq basis-full">{fora}</span>}
      {m.note && <span className="fx-pq basis-full">{m.note}</span>}
    </li>
  )
}

/** O estoque da campanha (o mestre cria, edita, entrega à ficha aberta e recolhe dela). */
function EstoqueDaCampanha({ fichaDoJogador }: { fichaDoJogador: string | null }) {
  const { ficha, dados } = useFu()
  const campanhaId = ficha.campaignId
  const estoque = useEstoqueDeMateriais(campanhaId)
  const [nome, setNome] = useState('')
  const [valor, setValor] = useState(VALOR_MINIMO)
  const [qtd, setQtd] = useState(1)
  const [recolher, setRecolher] = useState<Record<string, number>>({})
  const [ocupado, setOcupado] = useState(false)
  const executar = async (acao: () => Promise<unknown>, falha: string) => {
    setOcupado(true)
    try {
      await acao()
    } catch (e) {
      avisar(mensagemDoErro(e, falha), 'erro')
    } finally {
      setOcupado(false)
    }
  }
  return (
    <div className="flex flex-col gap-1.5">
      <h4 className="fu-heroicas-titulo">
        Estoque da campanha
        <DicaInfo texto="Os materiais que o grupo guarda. Com a ficha de um jogador aberta, passe unidades do estoque para ela, ou recolha da ficha para o estoque." />
      </h4>
      {estoque.data?.length === 0 && <p className="fx-pq m-0">O estoque está vazio.</p>}
      <ul className="fu-skills">
        {estoque.data?.map((m) => (
          <UmMaterialDoEstoque
            key={`${m.id}-${m.updatedAt}`}
            m={m}
            campanhaId={campanhaId}
            fichaDoJogador={fichaDoJogador}
          />
        ))}
      </ul>
      <div className="fx-row">
        <CampoDeTexto
          rotulo="Nome do novo material do estoque"
          placeholder="Novo material"
          valor={nome}
          maxLength={80}
          aoMudar={setNome}
        />
        <label className="fu-num">
          <span className="lb">Valor (z)</span>
          <CampoNumerico
            className="num"
            rotulo="Valor do novo material do estoque"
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
            rotulo="Quantidade do novo material do estoque"
            valor={qtd}
            min={0}
            max={999}
            aoMudar={setQtd}
          />
        </label>
        <button
          type="button"
          className="fu-botao"
          disabled={ocupado || !nome.trim()}
          onClick={() =>
            void executar(async () => {
              await criarMaterial(campanhaId, {
                name: nome.trim(),
                unitValue: valor,
                quantity: qtd,
                note: '',
              })
              setNome('')
            }, 'Não deu para criar o material.')
          }
        >
          Pôr no estoque
        </button>
      </div>
      {avisoDoValor(valor) && <span className="fx-pq">{avisoDoValor(valor)}</span>}
      {fichaDoJogador && dados.materials.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="lb">Recolher da ficha para o estoque</span>
          <ul className="fu-skills">
            {dados.materials.map((m) => (
              <li key={m.id} className="fu-skill flex-wrap">
                <span className="fu-skill-nome">
                  {m.name} · {zenit(m.value)} · {m.qty}×
                </span>
                <CampoNumerico
                  className="num"
                  rotulo={`Unidades de ${m.name} a recolher`}
                  valor={Math.min(recolher[m.id] ?? 1, m.qty)}
                  min={1}
                  max={m.qty}
                  aoMudar={(q) => setRecolher((r) => ({ ...r, [m.id]: q }))}
                />
                <button
                  type="button"
                  className="fu-botao"
                  disabled={ocupado}
                  onClick={() =>
                    void executar(
                      () =>
                        recolherMaterial(
                          campanhaId,
                          fichaDoJogador,
                          m.id,
                          Math.min(recolher[m.id] ?? 1, m.qty),
                        ),
                      'Não deu para recolher.',
                    )
                  }
                >
                  Recolher
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/** Os pedidos de fabricação: o mestre aprova ou recusa. */
function PedidosDeFabricacao() {
  const { ficha } = useFu()
  const campanhaId = ficha.campaignId
  const pedidos = usePedidosDeFabricacao(campanhaId)
  const [notas, setNotas] = useState<Record<string, string>>({})
  const [ocupado, setOcupado] = useState(false)
  const pendentes = pedidos.data?.filter((p) => p.status === 'pending') ?? []
  const recentes = pedidos.data?.filter((p) => p.status !== 'pending').slice(0, 5) ?? []
  const executar = async (acao: () => Promise<unknown>, falha: string) => {
    setOcupado(true)
    try {
      await acao()
    } catch (e) {
      avisar(mensagemDoErro(e, falha), 'erro')
    } finally {
      setOcupado(false)
    }
  }
  return (
    <div className="flex flex-col gap-1.5">
      <h4 className="fu-heroicas-titulo">
        Pedidos de fabricação
        <DicaInfo texto="Aprovar tira os materiais usados (por inteiro) e os zênites do artesão NPC da ficha, e põe o item na mochila com a nota 'Fabricado com ...'. Recusar não mexe em nada." />
      </h4>
      {pendentes.length === 0 && <p className="fx-pq m-0">Nenhum pedido pendente.</p>}
      <ul className="fu-skills">
        {pendentes.map((p) => (
          <li key={p.id} className="fu-skill flex-col items-stretch gap-1">
            <span>
              <b>{p.itemName}</b> · {p.characterName} ({p.ownerName}) · custo {zenit(p.cost)}
            </span>
            <span className="fx-pq">
              Artesão: {nomeDoArtesao(p)}
              {p.fee > 0 && ` · cobra ${zenit(p.fee)}`}
            </span>
            <span className="fx-pq">
              Materiais:{' '}
              {p.materials
                .map((m) => `${m.quantity}× ${m.name} (${zenit(m.unitValue)})`)
                .join(', ')}
            </span>
            {p.note && <span className="fx-pq">“{p.note}”</span>}
            <div className="fx-row">
              <button
                type="button"
                className="fu-botao"
                disabled={ocupado}
                onClick={() =>
                  void executar(() => aprovarFabricacao(campanhaId, p.id), 'Não deu para aprovar.')
                }
              >
                Aprovar
              </button>
              <CampoDeTexto
                rotulo="Motivo da recusa"
                placeholder="Motivo (opcional)"
                valor={notas[p.id] ?? ''}
                maxLength={200}
                aoMudar={(n) => setNotas((x) => ({ ...x, [p.id]: n }))}
              />
              <button
                type="button"
                className="fu-botao"
                disabled={ocupado}
                onClick={() =>
                  void executar(
                    () => recusarFabricacao(campanhaId, p.id, notas[p.id] ?? ''),
                    'Não deu para recusar.',
                  )
                }
              >
                Recusar
              </button>
            </div>
          </li>
        ))}
      </ul>
      {recentes.length > 0 && (
        <details>
          <summary>Decididos há pouco</summary>
          <ul className="fu-skills">
            {recentes.map((p) => (
              <li key={p.id} className="fu-skill">
                {p.itemName} · {p.characterName}: {rotuloDoStatus(p)}
                {p.decisionNote && p.status === 'rejected' && ` (${p.decisionNote})`}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

/** O painel do mestre: o estoque da campanha e os pedidos de fabricação. */
export function EstoqueEPedidosDoMestre({ fichaDoJogador }: { fichaDoJogador: string | null }) {
  // O mestre vendo a ficha de um jogador só lê a ficha; o estoque e os pedidos são dele, então os campos liberam.
  const contexto = useContext(ContextoDaFicha)
  return (
    <ContextoDaFicha.Provider value={contexto ? { ...contexto, podeEditar: true } : contexto}>
      <EstoqueDaCampanha fichaDoJogador={fichaDoJogador} />
      <PedidosDeFabricacao />
    </ContextoDaFicha.Provider>
  )
}
