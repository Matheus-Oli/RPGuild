import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import {
  AbasDoCard,
  BotaoAdicionar,
  CampoDeTexto,
  CampoNumerico,
  Pilulas,
  TextoLongo,
} from '../../../componentes/campos'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { ListaEditavel } from '../../../componentes/ListaEditavel'
import { useTextoQueCabe } from '../../../componentes/useTextoQueCabe'
import { TIPOS_DE_COMPANHEIRO, type Caracteristica, type Companheiro } from '../dados'
import { TIPO_DE_COMPANHEIRO } from '../textos'
import { useDnd } from '../useDnd'

export function Caracteristicas() {
  const { dados, mudarDados } = useDnd()
  const editavel = useEdicao()
  const [nova, setNova] = useState<{ name: string; source: string; text: string } | null>(null)
  const mudarLista = (f: (l: Caracteristica[]) => Caracteristica[]) =>
    mudarDados((d) => ({ features: f(d.features) }))

  const adicionar = () => {
    if (!nova?.name.trim()) return
    const c = {
      id: novoId(),
      name: nova.name.trim(),
      source: nova.source.trim(),
      text: nova.text.trim(),
    }
    mudarLista((l) => [...l, c])
    setNova(null)
  }

  return (
    <>
      <p className="cr-nota">
        Vêm da classe, da espécie, do antecedente e dos talentos. Por enquanto, você anota as suas.
      </p>
      <ListaEditavel
        itens={dados.features}
        aoMudar={mudarLista}
        nome={(c) => c.name}
        vazio={<p className="fx-pq">Nenhuma característica ainda.</p>}
      >
        {(c, { mudar, remover }) => (
          <div className="ca-it">
            <div className="ca-tit">
              <CampoDeTexto
                className="ca-nome"
                rotulo="Nome da característica"
                valor={c.name}
                aoMudar={(name) => mudar({ name })}
              />
              <CampoDeTexto
                className="ca-tag"
                rotulo={`Origem de ${c.name}`}
                placeholder="Origem"
                valor={c.source}
                aoMudar={(source) => mudar({ source })}
              />
            </div>
            <TextoLongo
              rotulo={`Descrição de ${c.name}`}
              placeholder="O que ela faz"
              valor={c.text}
              aoMudar={(text) => mudar({ text })}
            />
            {editavel && (
              <button type="button" className="bj-link ca-tirar" onClick={remover}>
                Remover
              </button>
            )}
          </div>
        )}
      </ListaEditavel>
      {nova ? (
        <div className="ca-form">
          <input
            className="ed-in"
            placeholder="Nome da característica"
            aria-label="Nome da característica"
            autoFocus
            value={nova.name}
            onChange={(e) => setNova({ ...nova, name: e.target.value })}
          />
          <input
            className="ed-in"
            placeholder="De onde vem? (classe, espécie, talento, mestre...)"
            aria-label="Origem"
            value={nova.source}
            onChange={(e) => setNova({ ...nova, source: e.target.value })}
          />
          <textarea
            className="ed-in"
            rows={2}
            placeholder="O que ela faz (dada pelo mestre, homebrew…)"
            aria-label="Descrição"
            value={nova.text}
            onChange={(e) => setNova({ ...nova, text: e.target.value })}
          />
          <div className="ca-form-pe">
            <button type="button" className="bj-link" onClick={() => setNova(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className="bj-link"
              disabled={!nova.name.trim()}
              onClick={adicionar}
            >
              <b>Adicionar</b>
            </button>
          </div>
        </div>
      ) : (
        <BotaoAdicionar onClick={() => setNova({ name: '', source: '', text: '' })}>
          Característica personalizada
        </BotaoAdicionar>
      )}
    </>
  )
}

const CAMPOS_DO_PERSONAGEM = [
  ['appearance', 'Aparência'],
  ['personality', 'Personalidade'],
  ['allies', 'Aliados e organizações'],
  ['enemies', 'Inimigos'],
  ['history', 'História'],
] as const

const ABAS = [
  { id: 'personagem', rotulo: 'Personagem' },
  { id: 'anotacoes', rotulo: 'Anotações' },
] as const

export function PersonagemEAnotacoes() {
  const { dados, mudarDados, ficha, mudarNotas } = useDnd()
  const [aba, setAba] = useState<(typeof ABAS)[number]['id']>('personagem')
  const anotacoes = typeof ficha.notes.text === 'string' ? ficha.notes.text : ''
  return (
    <>
      <AbasDoCard rotulo="Personagem ou anotações" opcoes={ABAS} valor={aba} aoMudar={setAba} />
      {aba === 'personagem' ? (
        <div className="pa-painel" role="tabpanel">
          {CAMPOS_DO_PERSONAGEM.map(([chave, rotulo]) => (
            <div key={chave} className="fx-def">
              <span className="lb">{rotulo}</span>
              <TextoLongo
                rotulo={rotulo}
                placeholder="—"
                valor={dados.personality[chave]}
                aoMudar={(v) => mudarDados({ personality: { [chave]: v } })}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="pa-painel fx-anot" role="tabpanel">
          <TextoLongo
            className="fx-anot-txt"
            rotulo="Anotações"
            placeholder="Pistas, nomes, o que fazer na próxima sessão..."
            valor={anotacoes}
            aoMudar={(text) => mudarNotas({ text })}
          />
          <span className="fx-pq">Só você e o mestre veem as anotações.</span>
        </div>
      )}
    </>
  )
}

const OPCOES_DE_TIPO = TIPOS_DE_COMPANHEIRO.map((t) => ({ id: t, rotulo: TIPO_DE_COMPANHEIRO[t] }))

const novoCompanheiro = (): Companheiro => ({
  id: novoId(),
  name: '',
  type: 'companion',
  hp: 1,
  ac: 10,
  speed: '',
  notes: '',
})

function ModalCompanheiro({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const { mudarDados } = useDnd()
  const [c, setC] = useState(novoCompanheiro)
  const [hp, setHp] = useState('')
  const [ac, setAc] = useState('')
  const cancelarRef = useTextoQueCabe<HTMLButtonElement>()
  const adicionarRef = useTextoQueCabe<HTMLButtonElement>()
  const inteiro = (t: string, padrao: number) => {
    const n = Number.parseInt(t, 10)
    return Number.isFinite(n) && n >= 0 ? n : padrao
  }

  const fechar = () => {
    setC(novoCompanheiro())
    setHp('')
    setAc('')
    onFechar()
  }
  const adicionar = () => {
    const novo = { ...c, name: c.name.trim(), hp: inteiro(hp, 1), ac: inteiro(ac, 10) }
    mudarDados((d) => ({ companions: [...d.companions, novo] }))
    fechar()
  }

  return (
    <Modal aberto={aberto} onFechar={fechar} rotuloId="cp-tit" className="ed-card">
      <div className="ed-cab">
        <h2 id="cp-tit">Adicionar companheiro</h2>
        <FecharModal onClick={fechar} className="static" />
      </div>
      <div className="ed-corpo">
        <label className="ed-campo">
          <span className="lb">Nome</span>
          <input
            data-autofoco
            value={c.name}
            placeholder="Ex.: Brasa"
            autoComplete="off"
            onChange={(e) => setC({ ...c, name: e.target.value })}
          />
        </label>
        <span className="lb">Tipo</span>
        <Pilulas
          rotulo="Tipo"
          opcoes={OPCOES_DE_TIPO}
          valor={c.type}
          aoMudar={(type) => setC({ ...c, type })}
        />
        <div className="ed-grade">
          <label className="ed-campo">
            <span className="lb">CA</span>
            <input
              inputMode="numeric"
              value={ac}
              placeholder="10"
              onChange={(e) => setAc(e.target.value)}
            />
          </label>
          <label className="ed-campo">
            <span className="lb">PV</span>
            <input
              inputMode="numeric"
              value={hp}
              placeholder="1"
              onChange={(e) => setHp(e.target.value)}
            />
          </label>
          <label className="ed-campo">
            <span className="lb">Deslocamento</span>
            <input
              value={c.speed}
              placeholder="9 m"
              onChange={(e) => setC({ ...c, speed: e.target.value })}
            />
          </label>
        </div>
        <label className="ed-campo">
          <span className="lb">Notas</span>
          <textarea
            rows={2}
            value={c.notes}
            placeholder="Criatura, ataques, o que ele sabe fazer..."
            onChange={(e) => setC({ ...c, notes: e.target.value })}
          />
        </label>
      </div>
      <div className="ed-pe">
        <Button ref={cancelarRef} type="button" size="linha" onClick={fechar}>
          CANCELAR
        </Button>
        <Button
          ref={adicionarRef}
          type="button"
          size="linha"
          disabled={!c.name.trim()}
          onClick={adicionar}
        >
          ADICIONAR
        </Button>
      </div>
    </Modal>
  )
}

export function Companheiros() {
  const { dados, mudarDados } = useDnd()
  const editavel = useEdicao()
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <ListaEditavel
        itens={dados.companions}
        aoMudar={(f) => mudarDados((d) => ({ companions: f(d.companions) }))}
        nome={(c) => c.name}
        vazio={<p className="fx-pq">Nenhum companheiro, montaria ou familiar.</p>}
      >
        {(c, { mudar, remover }) => (
          <div className="fx-comp cp-c">
            <div className="cp-t">
              <div>
                <CampoDeTexto
                  className="cp-nome"
                  rotulo="Nome do companheiro"
                  valor={c.name}
                  aoMudar={(name) => mudar({ name })}
                />
                <span className="fx-pq">{TIPO_DE_COMPANHEIRO[c.type]}</span>
              </div>
              {editavel && (
                <button
                  type="button"
                  className="cp-tirar"
                  aria-label={`Excluir ${c.name}`}
                  onClick={remover}
                >
                  <Trash2 aria-hidden="true" size={14} strokeWidth={1.8} /> Excluir
                </button>
              )}
            </div>
            <div className="fx-tiles fx-tiles3 num">
              <div className="ft">
                <span className="lb">CA</span>
                <CampoNumerico
                  className="fx-val2"
                  rotulo={`CA de ${c.name}`}
                  valor={c.ac}
                  min={0}
                  max={99}
                  aoMudar={(ac) => mudar({ ac })}
                />
              </div>
              <div className="ft">
                <span className="lb">PV</span>
                <CampoNumerico
                  className="fx-val2"
                  rotulo={`PV de ${c.name}`}
                  valor={c.hp}
                  min={0}
                  max={9999}
                  aoMudar={(hp) => mudar({ hp })}
                />
              </div>
              <div className="ft">
                <span className="lb">Desl.</span>
                <CampoDeTexto
                  className="fx-val2"
                  rotulo={`Deslocamento de ${c.name}`}
                  placeholder="—"
                  valor={c.speed}
                  aoMudar={(speed) => mudar({ speed })}
                />
              </div>
            </div>
            <TextoLongo
              rotulo={`Notas de ${c.name}`}
              placeholder="Notas"
              valor={c.notes}
              aoMudar={(notes) => mudar({ notes })}
            />
          </div>
        )}
      </ListaEditavel>
      <BotaoAdicionar onClick={() => setAberto(true)}>Adicionar companheiro</BotaoAdicionar>
      <ModalCompanheiro aberto={aberto} onFechar={() => setAberto(false)} />
    </>
  )
}
