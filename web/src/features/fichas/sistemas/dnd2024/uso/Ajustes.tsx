import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { BotaoAdicionar, CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { novoId } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { ATRIBUTOS, PERICIAS, type Ajuste } from '../dados'
import { NOME_DA_PERICIA, NOME_DO_ATRIBUTO } from '../textos'
import { useDnd } from '../useDnd'

/**
 * "Ajustes" (12.13): bônus que a regra não calcula (item mágico, bênção, regra da casa). O jogador
 * escolhe o alvo numa lista em português; o motor soma os ajustes por último e mostra cada um na
 * dica (i) do número ("+1 · Ajuste: bênção do templo").
 */

type TipoDeChave = 'atributo' | 'pericia' | 'atributoOuPericia'

const ALVOS: {
  id: string
  rotulo: string
  chave?: { tipo: TipoDeChave; obrigatoria?: boolean }
}[] = [
  { id: 'ac', rotulo: 'Classe de Armadura' },
  { id: 'hpMax', rotulo: 'PV máximos' },
  { id: 'initiative', rotulo: 'Iniciativa' },
  { id: 'speed', rotulo: 'Deslocamento (m)' },
  {
    id: 'abilityScore',
    rotulo: 'Valor de atributo',
    chave: { tipo: 'atributo', obrigatoria: true },
  },
  { id: 'savingThrow', rotulo: 'Salvaguarda', chave: { tipo: 'atributo' } },
  {
    id: 'abilityCheck',
    rotulo: 'Teste de atributo ou perícia',
    chave: { tipo: 'atributoOuPericia' },
  },
  { id: 'passive', rotulo: 'Valor passivo', chave: { tipo: 'pericia' } },
  { id: 'spellSaveDc', rotulo: 'CD de magia' },
  { id: 'spellAttack', rotulo: 'Ataque de magia' },
  { id: 'attackRoll', rotulo: 'Ataque com arma' },
  { id: 'damageRoll', rotulo: 'Dano com arma' },
]

const alvoDe = (id: string) => ALVOS.find((a) => a.id === id)

/** O nome de uma chave de perícia ou de atributo ("stealth" → "Furtividade"). */
const nomeDaChave = (k: string) =>
  (ATRIBUTOS as readonly string[]).includes(k)
    ? NOME_DO_ATRIBUTO[k as (typeof ATRIBUTOS)[number]].nome
    : (NOME_DA_PERICIA[k as (typeof PERICIAS)[number]] ?? k)

function SeletorDeChave({
  ajuste,
  aoMudar,
}: {
  ajuste: Ajuste
  aoMudar: (key: string | undefined) => void
}) {
  const chave = alvoDe(ajuste.target)?.chave
  if (!chave) return null
  const atributos = ATRIBUTOS.map((a) => ({ id: a as string, rotulo: NOME_DO_ATRIBUTO[a].nome }))
  const pericias = PERICIAS.map((p) => ({ id: p as string, rotulo: NOME_DA_PERICIA[p] }))
  const opcoes =
    chave.tipo === 'atributo'
      ? atributos
      : chave.tipo === 'pericia'
        ? pericias
        : [...atributos, ...pericias]
  return (
    <select
      className="ed fx-sel"
      aria-label="Qual"
      value={ajuste.key ?? ''}
      onChange={(e) => aoMudar(e.target.value || undefined)}
    >
      {!chave.obrigatoria && (
        <option value="">{chave.tipo === 'pericia' ? 'Todas as perícias' : 'Todos'}</option>
      )}
      {opcoes.map((o) => (
        <option key={o.id} value={o.id}>
          {o.rotulo}
        </option>
      ))}
    </select>
  )
}

function Conteudo({ onFechar }: { onFechar: () => void }) {
  const { dados, mudarDados } = useDnd()
  const mudarLista = (f: (l: Ajuste[]) => Ajuste[]) =>
    mudarDados((d) => ({ adjustments: f(d.adjustments) }))
  return (
    <>
      <div className="ed-cab">
        <h2 id="aj-tit">Ajustes</h2>
        <FecharModal onClick={onFechar} className="static" />
      </div>
      <div className="ed-corpo">
        <p className="fx-pq">
          Bônus ou penalidades que a regra não calcula (item mágico, bênção, regra da casa). Somam
          por último e aparecem na dica (i) do número, com a origem.
        </p>
        <ListaEditavel
          itens={dados.adjustments}
          aoMudar={mudarLista}
          nome={(a) => a.source}
          vazio={<p className="fx-pq">Nenhum ajuste.</p>}
        >
          {(a, { mudar, remover }) => (
            <div className="aj-lin">
              <div className="aj-linha">
                <select
                  className="ed fx-sel"
                  aria-label="Alvo do ajuste"
                  value={a.target}
                  onChange={(e) => {
                    const alvo = alvoDe(e.target.value)
                    mudar({
                      target: e.target.value,
                      key: alvo?.chave?.obrigatoria ? 'str' : undefined,
                    })
                  }}
                >
                  {ALVOS.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.rotulo}
                    </option>
                  ))}
                </select>
                <SeletorDeChave ajuste={a} aoMudar={(key) => mudar({ key })} />
                <span className="aj-valor num">
                  {a.value >= 0 && <span aria-hidden="true">+</span>}
                  <CampoNumerico
                    rotulo={`Valor do ajuste ${a.source || nomeDaChave(a.key ?? '')}`}
                    valor={a.value}
                    min={-999}
                    max={999}
                    aoMudar={(value) => mudar({ value })}
                  />
                </span>
                <BotaoRemover nome={a.source || 'ajuste'} onClick={remover} />
              </div>
              <div className="aj-linha">
                <CampoDeTexto
                  rotulo="Origem do ajuste"
                  placeholder="Origem (bênção do templo)"
                  valor={a.source}
                  aoMudar={(source) => mudar({ source })}
                />
                <CampoDeTexto
                  className="fx-pq"
                  rotulo="Nota do ajuste"
                  placeholder="Nota"
                  valor={a.note ?? ''}
                  aoMudar={(note) => mudar({ note: note || undefined })}
                />
              </div>
            </div>
          )}
        </ListaEditavel>
        <BotaoAdicionar
          onClick={() =>
            mudarLista((l) => [...l, { id: novoId(), target: 'ac', value: 1, source: '' }])
          }
        >
          Adicionar ajuste
        </BotaoAdicionar>
      </div>
      <div className="ed-pe">
        <Button type="button" size="linha" onClick={onFechar}>
          FECHAR
        </Button>
      </div>
    </>
  )
}

/** O botão "Ajustes" do cabeçalho da ficha e a lista (só o dono). */
export function BotaoDeAjustes() {
  const { dados, podeEditar } = useDnd()
  const [aberto, setAberto] = useState(false)
  if (!podeEditar) return null
  return (
    <>
      <button type="button" className="bj-link nv-bt" onClick={() => setAberto(true)}>
        <SlidersHorizontal aria-hidden="true" size={16} strokeWidth={1.8} /> Ajustes
        {dados.adjustments.length > 0 && ` (${dados.adjustments.length})`}
      </button>
      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        rotuloId="aj-tit"
        className="ed-card"
      >
        {aberto && <Conteudo onFechar={() => setAberto(false)} />}
      </Modal>
    </>
  )
}
