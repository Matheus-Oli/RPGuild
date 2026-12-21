import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Escolha } from '@/components/comum/Escolha'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { avisar } from '@/lib/avisos'
import { cancelarFabricacao, pedirFabricacao, usePedidosDeFabricacao } from '@/lib/api/materiais'
import { CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import type { ItemDoInventario } from '../dados'
import {
  ARTESAOS,
  maiorNivelDoGrupo,
  taxaDoArtesao,
  tetoDoEsboco,
  valorDosUsos,
  zenit,
  type Artesao,
} from '../natural/materiais'
import { mensagemDoErro, nomeDoArtesao, rotuloDoStatus } from '../natural/pedidos'
import { REGRA_FU } from '../regrasDaMesa'
import { resumoDoItem } from '../resumoDoItem'
import { useRegraDoFu } from '../atlas/useRegras'
import { useFu } from '../useFu'
import { Janela as JanelaDaArmaPersonalizada } from './ArmaPersonalizada'
import { JanelaDoItemRaro } from './ItemRaro'

type Etapa = 'principal' | 'raro' | 'arma'

/** O pedido de fabricação (esboço, materiais da ficha e quem fabrica); o mestre decide depois. */
function JanelaDeFabricacao({ onFechar }: { onFechar: () => void }) {
  const { dados, mudarDados, ficha } = useFu()
  const armasPersonalizadas = useRegraDoFu(REGRA_FU.customWeapons)
  const [etapa, setEtapa] = useState<Etapa>('principal')
  const [esboco, setEsboco] = useState<ItemDoInventario[] | null>(null)
  const [usos, setUsos] = useState<Record<string, number>>({})
  const [artesao, setArtesao] = useState<Artesao>('npc')
  const [quem, setQuem] = useState('')
  const [nota, setNota] = useState('')
  const [ocupado, setOcupado] = useState(false)

  if (etapa === 'raro')
    return (
      <JanelaDoItemRaro
        comoMestre={false}
        soComprar={false}
        onFechar={() => setEtapa('principal')}
        aoEscolher={(item) => {
          setEsboco([item])
          setEtapa('principal')
        }}
      />
    )
  if (etapa === 'arma')
    return (
      <JanelaDaArmaPersonalizada
        onFechar={() => setEtapa('principal')}
        aoEscolher={(itens) => {
          setEsboco(itens)
          setEtapa('principal')
        }}
      />
    )

  const custo = esboco?.[0]?.cost ?? 0
  const teto = tetoDoEsboco(dados)
  const valor = valorDosUsos(dados, usos)
  const taxa = taxaDoArtesao(artesao, custo)
  const sobra = valor - custo
  const temTinkerer = dados.classes.some((c) => c.catalog === 'tinkerer')
  const falta = !esboco
    ? 'Monte o esboço do item.'
    : custo <= 0
      ? 'O esboço precisa de um custo.'
      : valor < custo
        ? `Os materiais valem ${zenit(valor)} e o esboço custa ${zenit(custo)}: faltam ${zenit(custo - valor)}.`
        : taxa > dados.inventory.zenit
          ? `O artesão cobra ${zenit(taxa)} e você tem ${zenit(dados.inventory.zenit)}.`
          : null

  const enviar = async () => {
    if (falta || !esboco) return
    setOcupado(true)
    try {
      await pedirFabricacao(ficha.id, {
        crafterKind: artesao,
        crafterNote: quem.trim(),
        materials: Object.entries(usos)
          .filter(([, q]) => q > 0)
          .map(([id, quantity]) => ({ id, quantity })),
        items: esboco,
        note: nota.trim(),
      })
      avisar('Pedido de fabricação enviado ao mestre.')
      onFechar()
    } catch (e) {
      avisar(mensagemDoErro(e, 'Não deu para enviar o pedido.'), 'erro')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <AreaDeRolagem>
      <div className="flex flex-col gap-3.5 p-7 max-lg:p-5">
        <h2 id="fu-fabricar-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          Fabricar item raro
        </h2>
        <p className="m-0 text-muted-foreground">
          Precisa de um artesão NPC, um artefato ou um PJ inventor ou com ofício. Os materiais valem
          o valor total (a sobra se perde) e o mestre aprova o pedido.
        </p>

        <div className="flex flex-col gap-1.5">
          <span className="text-muted-foreground">1. Esboço</span>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => setEtapa('raro')}>
              Montar item raro…
            </Button>
            {armasPersonalizadas && (
              <Button type="button" onClick={() => setEtapa('arma')}>
                Arma personalizada…
              </Button>
            )}
          </div>
          {esboco && (
            <div className="flex flex-col gap-1" role="status">
              <b>
                {esboco[0].name} · <span className="num">{zenit(custo)}</span>
              </b>
              {resumoDoItem(esboco[0]) && <span className="fx-pq">{resumoDoItem(esboco[0])}</span>}
              {esboco.length > 1 && (
                <span className="fx-pq">E a segunda forma: {esboco[1].name}.</span>
              )}
            </div>
          )}
          <div className="fx-row">
            <span className="lb">
              Maior nível do grupo
              <DicaInfo texto="O esboço custa até 60 × o maior nível dos PJs; acima disso só avisa. Padrão: o nível desta ficha." />
            </span>
            <CampoNumerico
              className="num"
              rotulo="Maior nível do grupo"
              valor={maiorNivelDoGrupo(dados)}
              min={5}
              max={50}
              aoMudar={(groupLevel) => mudarDados(() => ({ crafting: { groupLevel } }))}
            />
          </div>
          {esboco && custo > teto && (
            <span className="fx-pq">
              Aviso: o esboço passa do teto de {zenit(teto)} (60 × nível {maiorNivelDoGrupo(dados)}
              ). O mestre decide.
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-muted-foreground">2. Materiais</span>
          {dados.materials.length === 0 && (
            <span className="fx-pq">A ficha não tem materiais.</span>
          )}
          <ul className="fu-skills">
            {dados.materials.map((m) => (
              <li key={m.id} className="fu-skill flex-wrap">
                <span className="fu-skill-nome">
                  {m.name || 'Material'} · {zenit(m.value)} (tem {m.qty})
                </span>
                <CampoNumerico
                  className="num"
                  rotulo={`Unidades de ${m.name || 'material'} a usar`}
                  valor={Math.min(usos[m.id] ?? 0, m.qty)}
                  min={0}
                  max={m.qty}
                  aoMudar={(q) => setUsos((u) => ({ ...u, [m.id]: q }))}
                />
              </li>
            ))}
          </ul>
          <span role="status">
            Valor dos materiais: <b className="num">{zenit(valor)}</b>
            {esboco && ` de ${zenit(custo)}`}
          </span>
          {esboco && sobra > 0 && (
            <span className="fx-pq">
              Aviso: os materiais passam do custo em {zenit(sobra)}; a sobra se perde.
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-muted-foreground">3. Quem fabrica</span>
          <Escolha
            rotulo="Quem fabrica"
            formato="botoes"
            compacta
            valor={artesao}
            opcoes={ARTESAOS.map((a) => ({ valor: a.id, rotulo: a.nome }))}
            aoMudar={(v) => v && setArtesao(v as Artesao)}
          />
          <span className="fx-pq">{ARTESAOS.find((a) => a.id === artesao)?.dica}</span>
          <CampoDeTexto
            rotulo="Nome do artesão"
            placeholder={
              artesao === 'npc'
                ? 'Nome do artesão NPC'
                : artesao === 'artifact'
                  ? 'Nome do artefato'
                  : 'Nome do PJ'
            }
            valor={quem}
            maxLength={80}
            aoMudar={setQuem}
          />
          {artesao === 'pc' && !temTinkerer && (
            <span className="fx-pq">
              Aviso: esta ficha não tem Inventor. Confira se o PJ que fabrica é inventor ou tem um
              ofício que sirva.
            </span>
          )}
          {taxa > 0 && (
            <span className="fx-pq">
              O artesão cobra {zenit(taxa)} (10% do custo), descontados da ficha quando o mestre
              aprovar.
            </span>
          )}
          <CampoDeTexto
            rotulo="Recado para o mestre"
            placeholder="Recado para o mestre (opcional)"
            valor={nota}
            maxLength={300}
            aoMudar={setNota}
          />
        </div>

        <p className="m-0 text-muted-foreground" role="status">
          {falta ?? 'Pronto para enviar.'}
        </p>
        <div className="mt-2 flex flex-wrap justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
          <Button type="button" onClick={onFechar}>
            CANCELAR
          </Button>
          <Button type="button" disabled={!!falta || ocupado} onClick={() => void enviar()}>
            PEDIR AO MESTRE
          </Button>
        </div>
      </div>
    </AreaDeRolagem>
  )
}

/** A fabricação de itens raros: o botão do pedido e os pedidos desta ficha. */
export function Fabricacao() {
  const { ficha } = useFu()
  const [aberto, setAberto] = useState(false)
  const pedidos = usePedidosDeFabricacao(ficha.campaignId)
  const meus = (pedidos.data ?? []).filter((p) => p.characterId === ficha.id).slice(0, 6)
  const cancelar = async (id: string) => {
    try {
      await cancelarFabricacao(ficha.campaignId, id)
    } catch (e) {
      avisar(mensagemDoErro(e, 'Não deu para cancelar.'), 'erro')
    }
  }
  return (
    <div className="flex flex-col gap-1.5">
      <h4 className="fu-heroicas-titulo">
        Fabricação de itens raros
        <DicaInfo texto="Regra opcional: um artesão NPC, um artefato ou um PJ inventor ou com ofício fabrica um item raro. Você monta o esboço (custo até 60 × o maior nível dos PJs), escolhe materiais de valor igual ou maior que o custo (usados por inteiro) e o mestre aprova. O artesão NPC cobra 10% do custo em zênites." />
      </h4>
      <div className="fu-conflito-bt">
        <button type="button" className="fu-botao" onClick={() => setAberto(true)}>
          Fabricar item raro…
        </button>
      </div>
      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        rotuloId="fu-fabricar-t"
        className="max-w-[640px]"
      >
        {aberto && <JanelaDeFabricacao onFechar={() => setAberto(false)} />}
      </Modal>
      {meus.length > 0 && (
        <ul className="fu-skills">
          {meus.map((p) => (
            <li key={p.id} className="fu-skill flex-wrap">
              <span className="fu-skill-nome">
                <b>{p.itemName}</b> · {zenit(p.cost)} · {nomeDoArtesao(p)}
              </span>
              <span className="fx-chip">{rotuloDoStatus(p)}</span>
              {p.status === 'pending' && (
                <button type="button" className="fu-botao" onClick={() => void cancelar(p.id)}>
                  Cancelar pedido
                </button>
              )}
              {p.status === 'rejected' &&
                p.decisionNote &&
                p.decisionNote !== 'Cancelado pelo jogador.' && (
                  <span className="fx-pq basis-full">Recusado: {p.decisionNote}</span>
                )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
