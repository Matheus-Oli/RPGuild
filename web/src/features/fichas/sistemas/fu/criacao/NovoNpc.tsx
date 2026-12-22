import { Crown, Skull, Truck, UserRound } from 'lucide-react'
import { useState } from 'react'
import type { ImagemNoForm } from '@/features/campanhas/imagens'
import { Escolha } from '@/components/comum/Escolha'
import { FecharModal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { SeletorDeRetrato } from '../../../SeletorDeRetrato'
import { useCriarFicha } from '../../../useCriarFicha'
import { dadosIniciais, type DadosFu } from '../dados'
import {
  ESPECIES_DE_NPC,
  NIVEL_DO_NPC,
  NOME_DA_ESPECIE,
  NOME_DO_POSTO,
  POSTOS_DE_NPC,
  type EspecieDeNpc,
  type PostoDeNpc,
} from '../npc/modelo'

export type TipoDeNpcDoFu = 'simples' | 'veiculo' | 'livro'

/** Os conjuntos de atributos do NPC (livro, p. 302): do maior dado para o menor, em MIG, DEX, INS, WLP. */
const CONJUNTOS = {
  todo: { nome: 'Pau pra toda obra (d8, d8, d8, d8)', dados: [8, 8, 8, 8] },
  padrao: { nome: 'Padrão (d10, d8, d8, d6)', dados: [10, 8, 8, 6] },
  especializado: { nome: 'Especializado (d10, d10, d6, d6)', dados: [10, 10, 6, 6] },
  super: { nome: 'Superespecializado (d12, d8, d6, d6)', dados: [12, 8, 6, 6] },
} as const
type ConjuntoDeAtributos = keyof typeof CONJUNTOS

function Cabecalho({ aoFechar }: { aoFechar: () => void }) {
  return (
    <div className="ed-cab">
      <div className="nf-tit">
        <h2 id="nf-tit">Novo NPC</h2>
        <span className="npc-selo">
          <Crown aria-hidden="true" size={13} strokeWidth={2} /> Ficha de NPC
        </span>
      </div>
      <FecharModal onClick={aoFechar} className="static" />
    </div>
  )
}

/** O primeiro passo do mestre no Fabula Ultima: NPC simplificado, veículo inimigo ou ficha completa. */
export function EscolherTipoDeNpc({
  aoEscolher,
  aoFechar,
}: {
  aoEscolher: (tipo: TipoDeNpcDoFu) => void
  aoFechar: () => void
}) {
  return (
    <>
      <Cabecalho aoFechar={aoFechar} />
      <div className="ed-corpo">
        <p className="fx-pq">Que tipo de ficha?</p>
        <div className="cr-tipos">
          <button type="button" className="cr-tipo" onClick={() => aoEscolher('simples')}>
            <Skull aria-hidden="true" size={22} strokeWidth={1.6} />
            <b>NPC ou Vilão</b>
            <span className="fx-pq">
              Pelas regras de NPC do livro: nível, espécie, patente e atributos. PV, PM e defesas
              saem da conta; serve também para o Vilão (Pontos de Ultima) e o Companheiro.
            </span>
          </button>
          <button type="button" className="cr-tipo" onClick={() => aoEscolher('veiculo')}>
            <Truck aria-hidden="true" size={22} strokeWidth={1.6} />
            <b>Veículo inimigo</b>
            <span className="fx-pq">Um NPC construto (Atlas Techno Fantasy, p. 66).</span>
          </button>
          <button type="button" className="cr-tipo" onClick={() => aoEscolher('livro')}>
            <UserRound aria-hidden="true" size={22} strokeWidth={1.6} />
            <b>Ficha completa de personagem</b>
            <span className="fx-pq">O assistente de criação do livro, sem travas.</span>
          </button>
        </div>
      </div>
    </>
  )
}

/** O NPC simplificado novo: nome, retrato, nível, espécie, posto e o conjunto de atributos. */
export function NovoNpcSimples({
  campanha,
  veiculo,
  aoFechar,
  aoCriar,
  aoVoltar,
}: {
  campanha: DetalheDaCampanha
  veiculo: boolean
  aoFechar: () => void
  aoCriar: () => void
  aoVoltar: () => void
}) {
  const [nome, setNome] = useState('')
  const [nivel, setNivel] = useState(10)
  const [especie, setEspecie] = useState<EspecieDeNpc>(veiculo ? 'construct' : 'humanoid')
  const [posto, setPosto] = useState<PostoDeNpc>('soldier')
  const [conjunto, setConjunto] = useState<ConjuntoDeAtributos>('padrao')
  const [retrato, setRetrato] = useState<ImagemNoForm>({ tipo: 'removida' })
  const { criar, criando, erro, erroNoNome, setErroNoNome } = useCriarFicha(campanha, aoCriar)
  const [mig, dex, ins, wlp] = CONJUNTOS[conjunto].dados
  const base = dadosIniciais()
  const dados: DadosFu = {
    ...base,
    kind: 'npc',
    level: nivel,
    attributes: { mig, dex, ins, wlp } as DadosFu['attributes'],
    npc: { ...base.npc, species: especie, rank: posto, vehicle: veiculo },
  }
  return (
    <>
      <Cabecalho aoFechar={aoFechar} />
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault()
          if (!criando) void criar(nome, retrato, dados)
        }}
      >
        <div className="ed-corpo">
          <SeletorDeRetrato retrato={retrato} aoMudar={setRetrato} nome={nome} />
          <label className="ed-campo">
            <span className="lb">Nome</span>
            <input
              data-autofoco
              value={nome}
              maxLength={80}
              autoComplete="off"
              placeholder={veiculo ? 'Ex.: Galeão de guerra' : 'Ex.: Capitão da guarda'}
              aria-invalid={!!erroNoNome}
              onChange={(e) => {
                setNome(e.target.value)
                setErroNoNome(null)
              }}
            />
            {erroNoNome && <span className="fx-pq text-vinho">{erroNoNome}</span>}
          </label>
          <label className="ed-campo">
            <span className="lb">
              Nível ({NIVEL_DO_NPC.min} a {NIVEL_DO_NPC.max})
            </span>
            <input
              type="number"
              min={NIVEL_DO_NPC.min}
              max={NIVEL_DO_NPC.max}
              value={nivel}
              onChange={(e) =>
                setNivel(
                  Math.min(
                    NIVEL_DO_NPC.max,
                    Math.max(
                      NIVEL_DO_NPC.min,
                      Math.round(Number(e.target.value) || NIVEL_DO_NPC.min),
                    ),
                  ),
                )
              }
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Escolha
              rotulo="Espécie"
              compacta
              valor={especie}
              opcoes={ESPECIES_DE_NPC.filter((e) => !veiculo || e === 'construct').map((e) => ({
                valor: e,
                rotulo: NOME_DA_ESPECIE[e],
              }))}
              aoMudar={(v) => v && setEspecie(v as EspecieDeNpc)}
            />
            <Escolha
              rotulo="Patente"
              compacta
              valor={posto}
              opcoes={POSTOS_DE_NPC.map((p) => ({ valor: p, rotulo: NOME_DO_POSTO[p] }))}
              aoMudar={(v) => v && setPosto(v as PostoDeNpc)}
            />
            <Escolha
              rotulo="Atributos"
              compacta
              valor={conjunto}
              opcoes={(Object.keys(CONJUNTOS) as ConjuntoDeAtributos[]).map((c) => ({
                valor: c,
                rotulo: CONJUNTOS[c].nome,
              }))}
              aoMudar={(v) => v && setConjunto(v as ConjuntoDeAtributos)}
            />
          </div>
          <p className="cr-nota">
            Os dados vão para VIG, DES, AST e VON nessa ordem; troque na ficha. Ataques, feitiços e
            poderes também se montam lá.
          </p>
          {erro && <span className="fx-pq text-vinho">{erro}</span>}
        </div>
        <div className="ed-pe">
          <Button type="button" size="linha" onClick={aoVoltar}>
            VOLTAR
          </Button>
          <Button type="submit" size="linha" disabled={criando}>
            {criando ? 'CRIANDO…' : 'CRIAR NPC'}
          </Button>
        </div>
      </form>
    </>
  )
}
