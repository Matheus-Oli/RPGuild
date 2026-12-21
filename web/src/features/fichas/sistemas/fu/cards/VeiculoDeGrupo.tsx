import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  declararPapelNoVeiculo,
  mudarEstadoDoVeiculo,
  useVeiculos,
  type PapelNoVeiculo,
  type VeiculoDeGrupo as Veiculo,
} from '@/lib/api/veiculos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import { ResumoDeNpc } from '../npc/FichaDeNpc'
import { PERFIL_DO_VEICULO } from '../npc/modelo'
import { estadoDoVeiculo } from '../npc/veiculoDeGrupo'
import { slTotal } from '../motor'
import { atualDa, perder } from '../regras'
import { useFu } from '../useFu'

const PASSOS = [-10, -5, -1, 1, 5, 10]

function Batalha({ campanhaId, v }: { campanhaId: string; v: Veiculo }) {
  const { ficha, dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState('')
  const e = estadoDoVeiculo(v)
  const papel = v.battle.crew?.[ficha.id] ?? null
  const piloto = slTotal(dados, 'personal-vehicle') > 0 && !!dados.vehicle.frame
  const tentar = async (f: () => Promise<unknown>) => {
    try {
      await f()
      setAviso('')
    } catch (x) {
      setAviso(mensagemDoErro(x))
    }
  }
  const gastarPm = (nome: string, custo: number) => {
    if (atualDa(dados, 'mp') < custo)
      return setAviso(`Falta PM na sua ficha (${custo}): o veículo gasta o PM de quem o controla.`)
    mudarDados((d) => perder(d, 'mp', custo))
    setAviso(`${nome}: −${custo} PM da sua ficha.`)
  }
  const gastarIp = () => {
    if (atualDa(dados, 'ip') < 1) return setAviso('Falta PI na sua ficha.')
    mudarDados((d) => perder(d, 'ip', 1))
    setAviso('−1 PI da sua ficha (só remédio, elixir, tônico ou fragmento elemental).')
  }
  const meusFeiticos = dados.spells.filter((s) => s.name.trim())
  return (
    <li className="flex flex-col gap-1.5 rounded border border-border p-2">
      <strong>{v.name}</strong>
      <ResumoDeNpc dados={e.npc} perfil={PERFIL_DO_VEICULO} />
      <span className="fx-pq num">
        PV {e.hp}/{e.hpMax} ({e.hpDaFicha} × {e.tripulantes} tripulante(s)) · crise ≤ {e.crise}
        {e.emCrise ? ' · EM CRISE' : ''} · PM {e.mp}/{e.mpMax}
        {e.rendido ? ' · RENDIDO' : ''}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <Escolha
          rotulo="Meu papel no veículo"
          compacta
          valor={papel ?? ''}
          vazia="Fora do veículo"
          opcoes={[
            { valor: 'crew', rotulo: 'Tripulante' },
            { valor: 'solo', rotulo: 'Personagem individual', desligada: !piloto },
          ]}
          aoMudar={(x) =>
            void tentar(() =>
              declararPapelNoVeiculo(
                campanhaId,
                v.id,
                ficha.id,
                x === 'crew' || x === 'solo' ? (x as PapelNoVeiculo) : null,
              ),
            )
          }
        />
        {!piloto && (
          <span className="fx-pq">
            Individual só para Piloto com Veículo Pessoal de tamanho adequado.
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <span className="fx-pq">PV do veículo:</span>
        {PASSOS.map((p) => (
          <button
            key={p}
            type="button"
            className="fu-botao"
            onClick={() =>
              void tentar(() =>
                mudarEstadoDoVeiculo(campanhaId, v.id, {
                  hp: Math.max(0, Math.min(e.hpMax, e.hp + p)),
                }),
              )
            }
          >
            {p > 0 ? `+${p}` : String(p)}
          </button>
        ))}
        <button
          type="button"
          className="fu-botao"
          onClick={() =>
            void tentar(() =>
              mudarEstadoDoVeiculo(campanhaId, v.id, { surrendered: !v.battle.surrendered }),
            )
          }
        >
          {v.battle.surrendered ? 'Cancelar rendição' : 'Render'}
        </button>
      </div>
      {editavel && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="fx-pq">Gastos da sua ficha:</span>
          {e.npc.spells.map((s) => (
            <button
              key={s.id}
              type="button"
              className="fu-botao"
              onClick={() => gastarPm(s.name, s.cost)}
            >
              {`${s.name} (${s.cost} PM)`}
            </button>
          ))}
          <button type="button" className="fu-botao" onClick={gastarIp}>
            Usar item (1 PI)
          </button>
        </div>
      )}
      {papel && meusFeiticos.length > 0 && (
        <span className="fx-pq">
          Feitiços da tripulação (do controlador do turno):{' '}
          {meusFeiticos.map((s) => `${s.name} (${s.mp} PM)`).join(', ')}.
        </span>
      )}
      {aviso && <span className="fx-pq">{aviso}</span>}
    </li>
  )
}

/** O Veículo de Grupo na ficha: papel na tripulação, PV compartilhados e gastos de MP e IP (p. 66–69). */
export function VeiculoDeGrupo() {
  const { ficha, mestre } = useFu()
  const veiculos = useVeiculos(ficha.campaignId, !ficha.isNpc)
  const ativos = (veiculos.data ?? []).filter((v) => v.battle.active)
  if (ficha.isNpc || !ativos.length) return null
  return (
    <div className="flex flex-col gap-1.5">
      <h4 className="fu-heroicas-titulo">
        Veículo de Grupo
        <DicaInfo texto="O mestre ligou o modo veículo. Marque se você é tripulante ou personagem individual (só Piloto). Os PV do veículo são os da ficha dele × o número de tripulantes; ele se rende com 0 PV. Os PM e os PI que ele gasta saem da ficha de quem o controla no turno. A tripulação fica fora da cena." />
      </h4>
      {mestre && (
        <span className="fx-pq">
          Você vê como mestre; o papel de cada jogador é marcado na ficha dele.
        </span>
      )}
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {ativos.map((v) => (
          <Batalha key={v.id} campanhaId={ficha.campaignId} v={v} />
        ))}
      </ul>
    </div>
  )
}
