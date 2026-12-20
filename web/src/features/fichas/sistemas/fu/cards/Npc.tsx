import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Escolha } from '@/components/comum/Escolha'
import { CampoDaDL } from '@/features/rolagens/CampoDaDL'
import { lerDL } from '@/features/rolagens/checkFu'
import { chaveDasFichas, criarFicha, vilaoEntraEmCena } from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { useEdicao } from '../../../componentes/edicao'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import { atualDa, definir, maximoDa, perder, recuperar } from '../regras'
import { TIPOS_DE_DANO } from '../equipamento'
import { FichaDeNpc } from '../npc/FichaDeNpc'
import { NOME_DA_ESPECIE } from '../npc/modelo'
import { REGRAS_DA_ESPECIE } from '../npc/especies'
import {
  escalonar,
  gastarUltima,
  modeloDaFicha,
  NOME_DO_VILAO,
  proximoNivelDeVilao,
  remendoDoModelo,
  SEM_CONDICOES,
  ULTIMA_DO_VILAO,
  ultimaAtual,
  type NivelDeVilao,
} from '../npc/ficha'
import { ataqueDoNpc, feiticoDoNpc } from '../testes'
import { useFu } from '../useFu'

/** O bloco do NPC: nível, espécie, posto, atributos, ataques, feitiços e poderes (passo 18). */
export function NpcFicha() {
  const { ficha, dados, mudarDados } = useFu()
  const editavel = useEdicao()
  return (
    <FichaDeNpc
      semNome
      dados={modeloDaFicha(dados, ficha.name)}
      editavel={editavel}
      aoMudar={(m) => mudarDados(remendoDoModelo(m))}
    />
  )
}

/** Quatro Traços, escolhas da espécie, "em cena" e Duplicar. */
export function NpcTracos() {
  const { ficha, dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const navegar = useNavigate()
  const queryClient = useQueryClient()
  const [erro, setErro] = useState<string | null>(null)
  const n = dados.npc
  const regra = REGRAS_DA_ESPECIE[n.species]
  const tracos = [0, 1, 2, 3].map((i) => n.traits[i] ?? '')

  const duplicar = async () => {
    setErro(null)
    try {
      const copia = await criarFicha(ficha.campaignId, {
        name: `${ficha.name} (cópia)`.slice(0, 80),
        data: {
          ...dados,
          system: 'fu',
          npc: {
            ...dados.npc,
            inScene: false,
            studyEpoch: 0,
            villain: { ...dados.npc.villain, ultima: null, spent: 0 },
          },
        },
      })
      void queryClient.invalidateQueries({ queryKey: chaveDasFichas(ficha.campaignId) })
      await navegar(`/campanhas/${ficha.campaignId}/fichas/${copia.id}`)
    } catch (e) {
      setErro(mensagemDoErro(e))
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="fx-pq">
        <b>{NOME_DA_ESPECIE[n.species]}:</b> {regra.texto}
      </p>
      {regra.escolha &&
        Array.from({ length: regra.escolha.quantos }, (_, i) => (
          <Escolha
            key={i}
            rotulo={`Tipo de dano ${i + 1} da espécie`}
            compacta
            desligada={!editavel}
            valor={n.choices[i] ?? ''}
            placeholder="Escolha o tipo…"
            opcoes={(regra.escolha?.entre ?? TIPOS_DE_DANO).map((t) => ({ valor: t, rotulo: t }))}
            aoMudar={(v) => {
              const novo = [...n.choices]
              while (novo.length < i) novo.push('')
              novo[i] = v
              mudarDados({ npc: { choices: novo } })
            }}
          />
        ))}
      <div className="flex flex-col gap-1">
        <span className="lb">Traços (o Vilão evoca por 1 Ponto de Ultima)</span>
        {tracos.map((t, i) => (
          <CampoDeTexto
            key={i}
            rotulo={`Traço ${i + 1}`}
            placeholder={`Traço ${i + 1}`}
            valor={t}
            maxLength={80}
            aoMudar={(v) => {
              const novo = [...tracos]
              novo[i] = v
              mudarDados({ npc: { traits: novo } })
            }}
          />
        ))}
      </div>
      {editavel && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="fu-botao"
            aria-pressed={n.inScene}
            title="Só NPC em cena pode ser estudado pelos jogadores"
            onClick={() => mudarDados({ npc: { inScene: !n.inScene } })}
          >
            {n.inScene ? 'Em cena (tirar)' : 'Pôr em cena'}
          </button>
          <button
            type="button"
            className="fu-botao"
            aria-pressed={n.vehicle}
            title="Veículo inimigo é um NPC construto (Atlas Techno Fantasy, p. 66)"
            onClick={() =>
              mudarDados({
                npc: { vehicle: !n.vehicle, ...(!n.vehicle ? { species: 'construct' } : {}) },
              })
            }
          >
            {n.vehicle ? 'É veículo inimigo' : 'Marcar como veículo inimigo'}
          </button>
          <button type="button" className="fu-botao" onClick={() => void duplicar()}>
            Duplicar
          </button>
        </div>
      )}
      {n.vehicle && (
        <p className="fx-pq">
          Veículo inimigo: um NPC construto. Se um Vilão o opera, é uma forma dele e os dois dividem
          os mesmos Pontos de Ultima.
        </p>
      )}
      {erro && <span className="fx-pq text-vinho">{erro}</span>}
    </div>
  )
}

const TIPOS_DE_VILAO: NivelDeVilao[] = ['none', 'minor', 'major', 'supreme']

/** O cartão do Vilão (livro, p. 101–103): tipo, Pontos de Ultima, Fuga, Recuperação, Escalonar. */
export function NpcVilao() {
  const { ficha, dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState<string | null>(null)
  const v = dados.npc.villain
  const atual = ultimaAtual(dados)
  const prox = proximoNivelDeVilao(v.tier)

  const avisarJogadores = async () => {
    try {
      const r = await vilaoEntraEmCena(ficha.campaignId, 1)
      setAviso(`+1 Fabula Point em ${r.characters} ficha(s) de jogador.`)
    } catch (e) {
      setAviso(mensagemDoErro(e))
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Escolha
        rotulo="Tipo de Vilão"
        compacta
        desligada={!editavel}
        valor={v.tier}
        opcoes={TIPOS_DE_VILAO.map((t) => ({ valor: t, rotulo: NOME_DO_VILAO[t] }))}
        aoMudar={(t) =>
          t &&
          mudarDados({
            npc: {
              villain: { tier: t as NivelDeVilao, ultima: ULTIMA_DO_VILAO[t as NivelDeVilao] },
            },
          })
        }
      />
      {v.tier === 'none' ? (
        <span className="fx-pq">NPC comum: sem Pontos de Ultima.</span>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <span className="lb">Pontos de Ultima</span>
            <CampoNumerico
              className="fx-val num"
              rotulo="Pontos de Ultima"
              valor={atual}
              min={0}
              max={15}
              aoMudar={(ultima) => mudarDados({ npc: { villain: { ultima } } })}
            />
            <span className="fx-pq">de {ULTIMA_DO_VILAO[v.tier]} (não recarregam)</span>
          </div>
          {atual === 0 && (
            <p className="fx-pq" role="status">
              Sem Pontos de Ultima: age como NPC comum até o mestre escalonar.
            </p>
          )}
          {editavel && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="fu-botao"
                disabled={atual < 1}
                title="Sai da cena (1 Ponto de Ultima)"
                onClick={() =>
                  mudarDados((d) => ({
                    npc: { ...gastarUltima(d, 1).npc, inScene: false },
                  }))
                }
              >
                Fuga
              </button>
              <button
                type="button"
                className="fu-botao"
                disabled={atual < 1}
                title="1 Ponto de Ultima: sai de todas as condições e recupera 50 PM"
                onClick={() => {
                  mudarDados((d) => gastarUltima(d, 1))
                  mudarDados(SEM_CONDICOES)
                  mudarDados((d) => recuperar(d, 'mp', 50))
                }}
              >
                Recuperação
              </button>
              {prox && (
                <button
                  type="button"
                  className="fu-botao"
                  title="Sobe o tipo, devolve os Pontos de Ultima e dá +1 Fabula Point aos jogadores"
                  onClick={() => {
                    mudarDados((d) => {
                      const r = escalonar(d)
                      return r ? { npc: { ...r.npc, studyEpoch: d.npc.studyEpoch + 1 } } : {}
                    })
                    void avisarJogadores()
                  }}
                >
                  Escalonar para {NOME_DO_VILAO[prox].toLowerCase()}
                </button>
              )}
            </div>
          )}
          {editavel && (
            <button
              type="button"
              className="fu-botao self-start"
              onClick={() => void avisarJogadores()}
            >
              Vilão entra em cena
            </button>
          )}
          {aviso && (
            <span className="fx-pq" role="status">
              {aviso}
            </span>
          )}
          <span className="fx-pq">
            Pontos de Ultima gastos nesta sessão (vale XP para os jogadores): <b>{v.spent}</b>
            {editavel && (
              <button
                type="button"
                className="bj-link ml-2"
                onClick={() => mudarDados({ npc: { villain: { spent: 0 } } })}
              >
                zerar
              </button>
            )}
          </span>
        </>
      )}
    </div>
  )
}

/** HP e MP do NPC (sem IP). */
export function NpcMedidas() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [quantia, setQuantia] = useState(1)
  return (
    <div className="fu-medidas">
      {(['hp', 'mp'] as const).map((m) => (
        <div key={m} className="fu-medida">
          <span className="lb fu-medida-nome">{m.toUpperCase()}</span>
          <span className="fu-medida-num num">
            <CampoNumerico
              className="fu-atual"
              rotulo={`${m.toUpperCase()} atual`}
              valor={atualDa(dados, m)}
              min={0}
              max={maximoDa(dados, m)}
              aoMudar={(v) => mudarDados((d) => definir(d, m, v))}
            />
            <span className="fu-de">/ {maximoDa(dados, m)}</span>
          </span>
          {editavel && (
            <span className="fu-medida-bt">
              <button
                type="button"
                className="fu-botao fu-botao-perigo"
                onClick={() => mudarDados((d) => perder(d, m, quantia))}
              >
                {m === 'hp' ? 'Dano' : 'Gastar'} {quantia}
              </button>
              <button
                type="button"
                className="fu-botao"
                onClick={() => mudarDados((d) => recuperar(d, m, quantia))}
              >
                {m === 'hp' ? 'Cura' : 'Recuperar'} {quantia}
              </button>
            </span>
          )}
        </div>
      ))}
      {editavel && (
        <label className="fu-quantia">
          <span className="lb">Quantos pontos</span>
          <input
            className="ed num"
            inputMode="numeric"
            aria-label="Quantos pontos os botões tiram ou devolvem"
            value={quantia}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const v = Number(e.target.value.replace(/\D/g, '').slice(0, 4))
              setQuantia(Math.max(1, v || 1))
            }}
          />
        </label>
      )}
    </div>
  )
}

/** Rolar os ataques e feitiços do NPC (feitiço gasta o PM depois de rolar). */
export function NpcAcoes() {
  const { dados, mudarDados } = useFu()
  const { podeRolar, rolar } = useRolarNaFicha()
  const [dl, setDl] = useState('')
  const n = dados.npc
  if (!n.attacks.length && !n.spells.length)
    return <span className="fx-pq">Sem ataques nem feitiços: adicione na ficha do NPC.</span>
  return (
    <div className="flex flex-col gap-2">
      {podeRolar && <CampoDaDL valor={dl} aoMudar={setDl} />}
      <ul className="fu-acoes">
        {n.attacks.map((a) => (
          <li key={a.id} className="fu-acao">
            <b>{a.name.trim() || 'Ataque'}</b>
            <span className="fx-pq">
              dano {a.damage} {a.type}
              {a.notes ? ` · ${a.notes}` : ''}
            </span>
            {podeRolar && (
              <button
                type="button"
                className="fu-botao self-start"
                onClick={async () => {
                  const r = await rolar({ ...ataqueDoNpc(dados, a), dl: lerDL(dl) })
                  if (r) setDl('')
                }}
              >
                Atacar
              </button>
            )}
          </li>
        ))}
        {n.spells.map((s) => (
          <li key={s.id} className="fu-acao">
            <b>{s.name.trim() || 'Feitiço'}</b>
            <span className="fx-pq">
              {s.cost} PM{s.target ? ` · ${s.target}` : ''}
              {s.damage != null ? ` · dano ${s.damage} ${s.type}` : ''}
              {s.effect ? ` · ${s.effect}` : ''}
            </span>
            {podeRolar && (
              <button
                type="button"
                className="fu-botao self-start"
                onClick={async () => {
                  const r = await rolar({ ...feiticoDoNpc(dados, s), dl: lerDL(dl) })
                  if (r) {
                    setDl('')
                    mudarDados((d) => perder(d, 'mp', s.cost))
                  }
                }}
              >
                Lançar
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
