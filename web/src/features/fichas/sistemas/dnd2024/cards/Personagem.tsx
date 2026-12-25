import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { textoDaRef, type ItemDaListagem, type RegistroDoConteudo } from '@/lib/api/conteudo'
import {
  AbasDoCard,
  BotaoAdicionar,
  CampoDeTexto,
  CampoNumerico,
  Pilulas,
  TextoLongo,
} from '../../../componentes/campos'
import { DaCampanha } from '../../../componentes/DaCampanha'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { useTextoQueCabe } from '../../../componentes/useTextoQueCabe'
import { NOME_DA_CATEGORIA_DE_TALENTO } from '../catalogo/filtros'
import { ModalDoCatalogo } from '../catalogo/ModalDoCatalogo'
import { NomeDoCatalogo } from '../catalogo/NomeDoCatalogo'
import { useRegistrosDoTipo } from '../criacao/catalogo'
import {
  TIPOS_DE_COMPANHEIRO,
  type Caracteristica,
  type Companheiro,
  type DadosDnd2024,
} from '../dados'
import { partesDaCriacao, poderesDaFicha } from '../homebrew'
import { lerRef, preRequisitoNaoCumprido, type Catalogo, type Numeros } from '../motor'
import { TIPO_DE_COMPANHEIRO } from '../textos'
import { useCatalogo, useDnd, useNumeros } from '../useDnd'

type Talento = DadosDnd2024['feats'][number]

const mesmaRef = (a: { slug: string; origin: string } | undefined, i: ItemDaListagem) =>
  !!a && a.slug === i.slug && a.origin === i.origin

/** Os talentos da ficha (de qualquer origem), com o aviso de pré-requisito não cumprido. */
function Talentos({ cat, n }: { cat: Catalogo | undefined; n: Numeros }) {
  const { dados, mudarDados } = useDnd()
  const nome = (t: Talento) => lerRef(cat, t.ref, 'feat').registro?.name ?? t.ref.slug
  if (!dados.feats.length) return null
  return (
    <>
      <div className="mg-cab">
        <span className="lb">Talentos</span>
      </div>
      <ListaEditavel
        itens={dados.feats}
        aoMudar={(f) => mudarDados((d) => ({ feats: f(d.feats) }))}
        nome={nome}
      >
        {(t, { remover }) => {
          const { registro, naoEncontrado } = lerRef(cat, t.ref, 'feat')
          const aviso = registro && preRequisitoNaoCumprido(registro, dados, n, cat)
          return (
            <div className="ca-it">
              <div className="ca-tit">
                <NomeDoCatalogo
                  className="ca-nome"
                  refDoCatalogo={t.ref}
                  nome={nome(t)}
                  naoEncontrado={naoEncontrado}
                />
                {registro && (
                  <span className="fx-pq">
                    {NOME_DA_CATEGORIA_DE_TALENTO[registro.data.category] ?? registro.data.category}
                  </span>
                )}
                <BotaoRemover nome={nome(t)} onClick={remover} />
              </div>
              {registro?.data.summary && <span className="fx-pq">{registro.data.summary}</span>}
              {aviso && <span className="fx-pq text-vinho">{aviso}</span>}
            </div>
          )
        }}
      </ListaEditavel>
    </>
  )
}

/** Os poderes em texto da classe e da subclasse criadas pelo mestre, até o nível atual. */
function PoderesDaClasse({ poderes }: { poderes: ReturnType<typeof poderesDaFicha> }) {
  if (!poderes.length) return null
  return (
    <>
      <div className="mg-cab">
        <span className="lb">Poderes da classe</span>
      </div>
      {poderes.map((p) => (
        <div key={p.id} className="ca-it">
          <div className="ca-tit">
            <b className="ca-nome">{p.name}</b>
            <span className="fx-pq">
              {p.de}, nível {p.level}
            </span>
          </div>
          {p.text && <span className="fx-pq whitespace-pre-line">{p.text}</span>}
        </div>
      ))}
    </>
  )
}

/** "Do catálogo" das características: característica de classe (vai para `features`) e talento. */
function CaracteristicaDoCatalogo({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const { dados, mudarDados } = useDnd()
  const n = useNumeros()
  const cat = useCatalogo()
  // Os talentos completos: o pré-requisito e o "repetível" não vêm na listagem leve.
  const { registros: talentos } = useRegistrosDoTipo('feat', undefined, { habilitado: aberto })
  const talento = (i: ItemDaListagem) =>
    i.type === 'feat' ? talentos?.find((t) => mesmaRef(t, i)) : undefined

  const adicionar = (r: RegistroDoConteudo) => {
    const ref = { type: r.type, slug: r.slug, origin: r.origin }
    if (r.type === 'feat') {
      mudarDados((d) => ({ feats: [...d.feats, { id: novoId(), ref, source: 'manual' }] }))
      return
    }
    const nova: Caracteristica = {
      id: novoId(),
      ref,
      name: r.name,
      source: '',
      text: r.data.summary ?? '',
    }
    mudarDados((d) =>
      d.features.some((f) => f.ref && textoDaRef(f.ref) === textoDaRef(ref))
        ? {}
        : { features: [...d.features, nova] },
    )
  }

  return (
    <ModalDoCatalogo
      aberto={aberto}
      onFechar={onFechar}
      titulo="Característica do catálogo"
      tipos={['feature', 'feat']}
      aviso={(i) => {
        const t = talento(i)
        return t ? preRequisitoNaoCumprido(t, dados, n, cat) : null
      }}
      bloqueio={(i) => {
        const ja =
          i.type === 'feat'
            ? dados.feats.some((f) => mesmaRef(f.ref, i)) && !talento(i)?.data.repeatable
            : dados.features.some((f) => mesmaRef(f.ref, i))
        return ja ? 'já está na ficha' : null
      }}
      aoAdicionar={adicionar}
    />
  )
}

export function Caracteristicas() {
  const { dados, mudarDados } = useDnd()
  const n = useNumeros()
  const cat = useCatalogo()
  const editavel = useEdicao()
  const poderes = poderesDaFicha(dados)
  const [nova, setNova] = useState<{ name: string; source: string; text: string } | null>(null)
  const [doCatalogo, setDoCatalogo] = useState(false)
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
        As da classe, da espécie e do antecedente já entram nos números. Aqui ficam as que você
        adiciona do catálogo ou anota.
      </p>
      <ListaEditavel
        itens={dados.features}
        aoMudar={mudarLista}
        nome={(c) => lerRef(cat, c.ref, 'feature').registro?.name ?? c.name}
        vazio={
          dados.feats.length || poderes.length ? null : (
            <p className="fx-pq">Nenhuma característica ainda.</p>
          )
        }
      >
        {(c, { mudar, remover }) => {
          // Do catálogo: nome e descrição vêm dele (o gravado é a reserva).
          if (c.ref) {
            const { registro, naoEncontrado } = lerRef(cat, c.ref, 'feature')
            const nome = registro?.name ?? c.name
            const resumo = registro?.data.summary ?? c.text
            return (
              <div className="ca-it">
                <div className="ca-tit">
                  <NomeDoCatalogo
                    className="ca-nome"
                    refDoCatalogo={c.ref}
                    nome={nome}
                    naoEncontrado={naoEncontrado}
                  />
                  {registro && <span className="fx-pq">Nível {registro.data.owner.level}</span>}
                  <BotaoRemover nome={nome} onClick={remover} />
                </div>
                {resumo && <span className="fx-pq">{resumo}</span>}
              </div>
            )
          }
          return (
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
          )
        }}
      </ListaEditavel>
      <PoderesDaClasse poderes={poderes} />
      <Talentos cat={cat} n={n} />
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
        <div className="ct-adicionar">
          <BotaoAdicionar onClick={() => setNova({ name: '', source: '', text: '' })}>
            Característica personalizada
          </BotaoAdicionar>
          <BotaoAdicionar onClick={() => setDoCatalogo(true)}>Do catálogo</BotaoAdicionar>
          <DaCampanha rotulo="Talento da campanha" tipos={['feat']} partes={partesDaCriacao} />
        </div>
      )}
      <CaracteristicaDoCatalogo aberto={doCatalogo} onFechar={() => setDoCatalogo(false)} />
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
            placeholder="Nome do companheiro"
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

/** O companheiro de um bloco de estatísticas: PV, CA e deslocamento vêm dele (e são editáveis). */
function doMonstro(r: RegistroDoConteudo, type: Companheiro['type']): Companheiro {
  const m = (r as RegistroDoConteudo<'monster'>).data
  return {
    id: novoId(),
    ref: { type: r.type, slug: r.slug, origin: r.origin },
    name: r.name,
    type,
    hp: m.hp?.average ?? 1,
    ac: m.ac?.[0]?.value ?? 10,
    speed: m.speedText ?? '',
    notes: '',
  }
}

export function Companheiros() {
  const { dados, mudarDados } = useDnd()
  const cat = useCatalogo()
  const editavel = useEdicao()
  const [aberto, setAberto] = useState(false)
  const [doCatalogo, setDoCatalogo] = useState(false)
  const [tipo, setTipo] = useState<Companheiro['type']>('companion')
  return (
    <>
      <ListaEditavel
        itens={dados.companions}
        aoMudar={(f) => mudarDados((d) => ({ companions: f(d.companions) }))}
        nome={(c) => c.name.trim() || lerRef(cat, c.ref, 'monster').registro?.name || 'Companheiro'}
        vazio={<p className="fx-pq">Nenhum companheiro, montaria ou familiar.</p>}
      >
        {(c, { mudar, remover }) => (
          <div className="fx-comp cp-c">
            <div className="cp-t">
              <div>
                {/* O nome é do jogador; com `ref`, o bloco do catálogo segue dando as estatísticas. */}
                <CampoDeTexto
                  className="cp-nome"
                  rotulo="Nome do companheiro"
                  valor={c.name}
                  aoMudar={(name) => mudar({ name })}
                />
                {c.ref && (
                  <NomeDoCatalogo
                    className="fx-pq"
                    refDoCatalogo={c.ref}
                    nome={lerRef(cat, c.ref, 'monster').registro?.name ?? c.name}
                    naoEncontrado={lerRef(cat, c.ref, 'monster').naoEncontrado}
                  />
                )}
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
      <div className="ct-adicionar">
        <BotaoAdicionar onClick={() => setAberto(true)}>Adicionar companheiro</BotaoAdicionar>
        <BotaoAdicionar onClick={() => setDoCatalogo(true)}>Do catálogo</BotaoAdicionar>
      </div>
      <ModalCompanheiro aberto={aberto} onFechar={() => setAberto(false)} />
      <ModalDoCatalogo
        aberto={doCatalogo}
        onFechar={() => setDoCatalogo(false)}
        titulo="Companheiro do catálogo"
        tipos={['monster']}
        extras={() => (
          <div className="ct-extras">
            <Pilulas rotulo="Tipo" opcoes={OPCOES_DE_TIPO} valor={tipo} aoMudar={setTipo} />
          </div>
        )}
        aoAdicionar={(r) =>
          mudarDados((d) => ({ companions: [...d.companions, doMonstro(r, tipo)] }))
        }
      />
    </>
  )
}
