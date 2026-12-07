import { useState } from 'react'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import {
  AbasDoCard,
  BotaoAdicionar,
  CampoDeTexto,
  CampoNumerico,
} from '../../../componentes/campos'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { useTextoQueCabe } from '../../../componentes/useTextoQueCabe'
import { carga, MAXIMO_DE_SINTONIZADOS, pesoEmKg, sintonizados } from '../calculos'
import type { ItemDoInventario } from '../dados'
import { useDnd, useNumeros } from '../useDnd'
import { DicaDoNumero } from './DicaDoNumero'

type Onde = 'equipment' | 'backpack'

/** "Carga 12,5 kg", no cabeçalho do card; com o catálogo, "de 112,5 kg" (a capacidade, 12.10). */
export function CargaNoCabecalho() {
  const { dados } = useDnd()
  const n = useNumeros()
  const { capacidade } = n.carga
  const acima = n.doCatalogo && carga(dados) > capacidade.valor
  return (
    <span className={acima ? 'fb-dica text-vinho num' : 'fb-dica num'}>
      Carga <b>{pesoEmKg(carga(dados))}</b>
      {n.doCatalogo && <> de {pesoEmKg(capacidade.valor)}</>} kg
      <DicaDoNumero numeros={n} nome="Capacidade" numero={capacidade} unidade=" kg" />
    </span>
  )
}

function Lista({ onde, titulo }: { onde: Onde; titulo: string }) {
  const { dados, mudarDados } = useDnd()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState(false)
  const itens = dados.inventory[onde]
  const lotado = sintonizados(dados) >= MAXIMO_DE_SINTONIZADOS
  return (
    <>
      <div className="fx-item fx-item-cab lb">
        <span>{titulo}</span>
        <span>Qtd.</span>
        <span>Peso</span>
        <span />
      </div>
      <ListaEditavel
        itens={itens}
        aoMudar={(f) => mudarDados((d) => ({ inventory: { [onde]: f(d.inventory[onde]) } }))}
        nome={(i) => i.name}
        vazio={<p className="fx-pq">Vazio.</p>}
      >
        {(it, { mudar, remover }) => (
          <div className="fx-item num">
            <span className="fx-item-nome">
              <CampoDeTexto
                rotulo="Item"
                placeholder="Item"
                title={it.notes || undefined}
                valor={it.name}
                aoMudar={(name) => mudar({ name })}
              />
              <span className="fx-tag pers" title="Criado por você">
                pers.
              </span>
              <button
                type="button"
                className="mg-conc"
                aria-pressed={it.equipped}
                title={it.equipped ? 'Equipado' : 'Não equipado'}
                aria-label={it.equipped ? `Desequipar ${it.name}` : `Equipar ${it.name}`}
                disabled={!editavel}
                onClick={() => mudar({ equipped: !it.equipped })}
              >
                E
              </button>
              <button
                type="button"
                className="mg-conc"
                aria-pressed={it.attuned}
                title={it.attuned ? 'Sintonizado' : 'Não sintonizado'}
                aria-label={it.attuned ? `Dessintonizar ${it.name}` : `Sintonizar ${it.name}`}
                disabled={!editavel}
                onClick={() => {
                  // No máximo 3 sintonizados: o 4º é bloqueado com o aviso.
                  if (!it.attuned && lotado) {
                    setAviso(true)
                    return
                  }
                  setAviso(false)
                  mudar({ attuned: !it.attuned })
                }}
              >
                S
              </button>
            </span>
            <CampoNumerico
              className="fx-q"
              rotulo={`Quantidade de ${it.name}`}
              valor={it.qty}
              min={0}
              max={99999}
              aoMudar={(qty) => mudar({ qty })}
            />
            <CampoNumerico
              className="fx-p"
              decimal
              rotulo={`Peso de ${it.name}, em kg`}
              valor={it.weight}
              min={0}
              max={99999}
              aoMudar={(weight) => mudar({ weight })}
            />
            <BotaoRemover nome={it.name} onClick={remover} />
          </div>
        )}
      </ListaEditavel>
      {aviso && lotado && (
        <p className="fx-pq text-vinho" role="alert">
          Já há {MAXIMO_DE_SINTONIZADOS} itens sintonizados, o máximo. Dessintonize um antes.
        </p>
      )}
    </>
  )
}

const ABAS = [
  { id: 'livro', rotulo: 'Do livro' },
  { id: 'pers', rotulo: 'Personalizado' },
  { id: 'mestre', rotulo: 'Do mestre' },
] as const

const vazio = { name: '', qty: '1', weight: '', notes: '' }

/** "Adicionar item": por enquanto só o Personalizado (Do livro e Do mestre vêm depois). */
function ModalAdicionarItem({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const { mudarDados } = useDnd()
  const [aba, setAba] = useState<(typeof ABAS)[number]['id']>('pers')
  const [form, setForm] = useState(vazio)
  const [onde, setOnde] = useState<Onde>('backpack')
  const cancelarRef = useTextoQueCabe<HTMLButtonElement>()
  const adicionarRef = useTextoQueCabe<HTMLButtonElement>()

  const fechar = () => {
    setForm(vazio)
    onFechar()
  }

  const adicionar = () => {
    const qtd = Number.parseInt(form.qty, 10)
    const peso = Number(form.weight.replace(',', '.'))
    const item: ItemDoInventario = {
      id: novoId(),
      name: form.name.trim(),
      qty: Number.isFinite(qtd) && qtd >= 0 ? qtd : 1,
      weight: Number.isFinite(peso) && peso >= 0 ? peso : 0,
      notes: form.notes.trim(),
      equipped: false,
      attuned: false,
    }

    mudarDados((d) => ({ inventory: { [onde]: [...d.inventory[onde], item] } }))
    fechar()
  }

  return (
    <Modal aberto={aberto} onFechar={fechar} rotuloId="iv-tit" className="ed-card iv-card">
      <div className="ed-cab">
        <h2 id="iv-tit">Adicionar item</h2>
        <FecharModal onClick={fechar} className="static" />
      </div>
      <div className="ed-corpo">
        <AbasDoCard rotulo="Origem do item" opcoes={ABAS} valor={aba} aoMudar={setAba} />
        {aba === 'pers' ? (
          <>
            <label className="ed-campo">
              <span className="lb">Nome</span>
              <input
                data-autofoco
                value={form.name}
                placeholder="Ex.: Espada do pai de Rowan"
                autoComplete="off"
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <div className="ed-grade">
              <label className="ed-campo">
                <span className="lb">Quantidade</span>
                <input
                  inputMode="numeric"
                  value={form.qty}
                  onChange={(e) => setForm({ ...form, qty: e.target.value })}
                />
              </label>
              <label className="ed-campo">
                <span className="lb">Peso (kg)</span>
                <input
                  inputMode="decimal"
                  value={form.weight}
                  placeholder="0"
                  onChange={(e) => setForm({ ...form, weight: e.target.value })}
                />
              </label>
              <span />
            </div>
            <label className="ed-campo">
              <span className="lb">Descrição</span>
              <textarea
                rows={3}
                value={form.notes}
                placeholder="O que o item faz ou de onde veio"
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </label>
            <div className="iv-onde">
              <span className="lb">Guardar em</span>
              <div className="bj-chips">
                <button
                  type="button"
                  className="bj-chip"
                  aria-pressed={onde === 'equipment'}
                  onClick={() => setOnde('equipment')}
                >
                  Equipamento
                </button>
                <button
                  type="button"
                  className="bj-chip"
                  aria-pressed={onde === 'backpack'}
                  onClick={() => setOnde('backpack')}
                >
                  Mochila
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className="iv-vazio">
            {aba === 'livro'
              ? 'Em breve: os itens do livro (SRD 5.2), com busca e categorias.'
              : 'Em breve: os itens que o mestre criar para a campanha e entregar a você.'}
          </p>
        )}
      </div>
      <div className="ed-pe">
        <Button ref={cancelarRef} type="button" size="linha" onClick={fechar}>
          CANCELAR
        </Button>
        {aba === 'pers' && (
          <Button
            ref={adicionarRef}
            type="button"
            size="linha"
            disabled={!form.name.trim()}
            onClick={adicionar}
          >
            ADICIONAR ITEM
          </Button>
        )}
      </div>
    </Modal>
  )
}

export function Inventario() {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <Lista onde="equipment" titulo="Equipamento" />
      <Lista onde="backpack" titulo="Mochila" />
      <BotaoAdicionar onClick={() => setAberto(true)}>Adicionar item</BotaoAdicionar>
      <ModalAdicionarItem aberto={aberto} onFechar={() => setAberto(false)} />
    </>
  )
}

interface Moeda {
  chave: 'cp' | 'sp' | 'ep' | 'gp' | 'pp'
  sigla: string
  nome: string
  cor: string
  /** Moeda opcional: só aparece com essa chave ligada. */
  extra?: 'showEp' | 'showPp'
}

const MOEDAS: Moeda[] = [
  { chave: 'cp', sigla: 'PC', nome: 'peça de cobre', cor: '#b87333' },
  { chave: 'sp', sigla: 'PP', nome: 'peça de prata', cor: '#c0c0c0' },
  { chave: 'ep', sigla: 'PE', nome: 'peça de electro', cor: '#d8c77a', extra: 'showEp' },
  { chave: 'gp', sigla: 'PO', nome: 'peça de ouro', cor: '#d4a24c' },
  { chave: 'pp', sigla: 'PL', nome: 'peça de platina', cor: '#e5e4e2', extra: 'showPp' },
]

export function Moedas() {
  const { dados, mudarDados, podeEditar } = useDnd()
  const c = dados.coins
  const visiveis = MOEDAS.filter((m) => !m.extra || c[m.extra])
  const ocultas = MOEDAS.filter((m) => m.extra && !c[m.extra])
  return (
    <>
      <div className="fx-moedas num">
        {visiveis.map((m) => (
          <div key={m.chave} className="ft fx-moeda-t" title={m.nome}>
            {m.extra && podeEditar && (
              <button
                type="button"
                className="fx-moeda-x"
                aria-label={`Ocultar ${m.nome}`}
                title={`Ocultar ${m.nome}`}
                onClick={() => m.extra && mudarDados({ coins: { [m.extra]: false } })}
              >
                ×
              </button>
            )}
            <span className="lb">
              <i className="fx-moeda" style={{ background: m.cor }} />
              {m.sigla}
            </span>
            <CampoNumerico
              className="fx-val2"
              rotulo={`Quantidade de ${m.nome}`}
              valor={c[m.chave]}
              min={0}
              max={9999999}
              aoMudar={(v) => mudarDados({ coins: { [m.chave]: v } })}
            />
          </div>
        ))}
      </div>
      {podeEditar && ocultas.length > 0 && (
        <div className="fx-moedas-add">
          {ocultas.map((m) => (
            <button
              key={m.chave}
              type="button"
              className="bj-link"
              onClick={() => m.extra && mudarDados({ coins: { [m.extra]: true } })}
            >
              + {m.nome.replace('peça', 'Peça')}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
