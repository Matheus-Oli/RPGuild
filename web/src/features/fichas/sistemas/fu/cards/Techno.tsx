import { useState } from 'react'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import { SECOES_DO_RELOGIO_MENTAL } from '../dados'
import { FichaDeNpc } from '../npc/FichaDeNpc'
import { CampoDaDL } from '@/features/rolagens/CampoDaDL'
import { lerDL } from '@/features/rolagens/checkFu'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import {
  calcularNpc,
  normalizarNpc,
  npcVazio,
  perfilDoFamiliar,
  type DadosDoNpc,
} from '../npc/modelo'
import { ataqueDoFamiliar, feiticoDoFamiliar } from '../testes'
import { slTotal, temHeroica } from '../motor'
import { atualDa, dadoAtual, defense, emCrisis, magicDefense, perder, recuperar } from '../regras'
import { useFu } from '../useFu'
import { bonusDeNivelDoDom, custoDoDom, DONS, textoDoDom, TIPOS_DO_DOM } from '../techno/dons'
import {
  CUSTO_DE_ESTENDER,
  custoDeTeriomorfose,
  maximoDeTerioformas,
  terioformaDoCatalogo,
} from '../techno/terioformas'
import { Aprendidos } from './Atlas'
import { MandarEfeito } from './MandarEfeito'
import { Escolha } from '@/components/comum/Escolha'
import { efeito } from '../efeitosRecebidos'
import { VeiculoDeGrupo } from './VeiculoDeGrupo'
import { VeiculoPessoal } from './Veiculo'

const Botao = ({
  children,
  onClick,
  desligado,
  titulo,
}: {
  children: string
  onClick: () => void
  desligado?: boolean
  titulo?: string
}) => (
  <button type="button" className="fu-botao" disabled={desligado} title={titulo} onClick={onClick}>
    {children}
  </button>
)

const Titulo = ({ children, dica }: { children: string; dica?: string }) => (
  <h4 className="fu-heroicas-titulo">
    {children}
    {dica && <DicaInfo texto={dica} />}
  </h4>
)

// ---------------------------------------------------------------- Esper

function Psiquico() {
  const { dados, ficha, mudarDados } = useFu()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState('')
  // Efeitos automáticos (passo D): o dom que vai para a ficha de outra criatura.
  const [paraMandar, setParaMandar] = useState<{
    id: string
    quem: 'aliado' | 'inimigo'
    nome: string
    efeito: { hp?: number; mp?: number }
  } | null>(null)
  const [condicao, setCondicao] = useState('')
  const gl = slTotal(dados, 'psychic-gifts')
  const dons = dados.learned.filter((l) => l.kind === 'gift')
  if (gl === 0 && dons.length === 0 && dados.mentalClock === 0) return null
  const secoes = dados.mentalClock
  const custo = custoDoDom(secoes)
  const usar = (id: string) => {
    if (atualDa(dados, 'mp') < custo) return setAviso(`Falta PM (${custo}).`)
    setParaMandar(null)
    setCondicao(id === 'psychic-retaliation' ? 'dazed' : '')
    mudarDados((d) => ({
      ...perder(d, 'mp', custo),
      mentalClock: Math.min(SECOES_DO_RELOGIO_MENTAL, d.mentalClock + 1),
    }))
    const nome = DONS.find((x) => x.id === id)?.nome
    const base = `${nome}: −${custo} PM, o Relógio Mental avançou.`
    // Os números que o dom usa são os do texto mostrado (seções de agora, mínimo 1).
    const s = Math.max(1, secoes)
    if (id === 'psychic-shield') {
      const valor = dadoAtual(dados, 'wlp') + 2 * s
      return setAviso(
        `${base} Neste teste: Defesa ${Math.max(valor, defense(dados))} e Defesa Mágica ${Math.max(valor, magicDefense(dados))}.`,
      )
    }
    const nv = bonusDeNivelDoDom(dados.level)
    if (id === 'life-transfer') {
      const pv = 5 + 5 * s + nv
      if (emCrisis(dados)) {
        mudarDados((d) => recuperar(d, 'hp', pv))
        return setAviso(`${base} Você recuperou ${pv} PV.`)
      }
      setParaMandar({ id, quem: 'aliado', nome: nome ?? '', efeito: { hp: pv } })
      return setAviso(
        `${base} Você não está em crise: os ${pv} PV vão para um aliado em crise que seja o seu foco.`,
      )
    }
    if (id === 'comforting-presence') {
      setParaMandar({ id, quem: 'aliado', nome: nome ?? '', efeito: { mp: 10 + 5 * s + nv } })
      return setAviso(`${base} ${textoDoDom(id, s, dados.level)}`)
    }
    if (id === 'psychic-retaliation') {
      setParaMandar({ id, quem: 'inimigo', nome: nome ?? '', efeito: { mp: -(5 + 5 * s + nv) } })
      return setAviso(`${base} ${textoDoDom(id, s, dados.level)}`)
    }
    if (TIPOS_DO_DOM[id])
      return setAviso(
        `${base} Para somar no dano sozinho, escolha o dom no card Ataques ou no feitiço antes de rolar.`,
      )
    setAviso(base)
  }
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="O Relógio Mental do Esper tem 4 seções e zera no fim da cena. Cada dom psíquico custa 5 PM × as seções preenchidas (mínimo 5) e preenche mais uma seção.">
        Dons Psíquicos (Esper)
      </Titulo>
      <div className="flex flex-wrap items-center gap-2">
        <span className="fx-pq num">
          Relógio Mental {secoes} / {SECOES_DO_RELOGIO_MENTAL}
        </span>
        {editavel && (
          <>
            <Botao
              desligado={secoes <= 0}
              onClick={() => mudarDados((d) => ({ mentalClock: Math.max(0, d.mentalClock - 1) }))}
            >
              −
            </Botao>
            <Botao
              desligado={secoes >= SECOES_DO_RELOGIO_MENTAL}
              onClick={() =>
                mudarDados((d) => ({
                  mentalClock: Math.min(SECOES_DO_RELOGIO_MENTAL, d.mentalClock + 1),
                }))
              }
            >
              +
            </Botao>
          </>
        )}
        <span className="fx-pq">Próximo dom: {custo} PM</span>
      </div>
      {dons.map((l) => {
        const dom = DONS.find((x) => x.id === l.catalog)
        if (!dom) return null
        return (
          <div key={l.id} className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <strong>{dom.nome}</strong>
              <span className="fx-pq">{dom.evento}</span>
              {editavel && <Botao onClick={() => usar(dom.id)}>Usar</Botao>}
            </div>
            <span className="fx-pq">{textoDoDom(dom.id, Math.max(1, secoes), dados.level)}</span>
          </div>
        )
      })}
      {aviso && <span className="fx-pq">{aviso}</span>}
      {paraMandar && (
        <>
          {paraMandar.id !== 'life-transfer' && (
            <Escolha
              rotulo={
                paraMandar.id === 'psychic-retaliation'
                  ? 'Condição do inimigo'
                  : 'Condição que o aliado tira (se for o seu foco)'
              }
              formato="botoes"
              compacta
              valor={condicao}
              opcoes={[
                ...(paraMandar.id === 'comforting-presence'
                  ? [
                      { valor: '', rotulo: 'Nenhuma' },
                      { valor: 'enraged', rotulo: 'Enfurecido' },
                    ]
                  : []),
                { valor: 'dazed', rotulo: 'Atordoado' },
                { valor: 'shaken', rotulo: 'Abalado' },
              ]}
              aoMudar={(v) => setCondicao(v ?? '')}
            />
          )}
          <MandarEfeito
            quem={paraMandar.quem}
            efeito={efeito(ficha.name, paraMandar.nome, {
              ...paraMandar.efeito,
              ...(paraMandar.id === 'psychic-retaliation'
                ? { statuses: [condicao || 'dazed'] }
                : paraMandar.id === 'comforting-presence' && condicao
                  ? { clear: [condicao] }
                  : {}),
            })}
          />
        </>
      )}
      <Aprendidos tipos={['gift']} nome="Dons aprendidos" />
    </div>
  )
}

// ---------------------------------------------------------------- Mutant

function Teriomorfose() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState('')
  const sl = slTotal(dados, 'theriomorphosis')
  const formas = dados.learned.filter((l) => l.kind === 'therioform')
  if (
    sl === 0 &&
    formas.length === 0 &&
    dados.mutant.active.length === 0 &&
    slTotal(dados, 'biophagy') === 0
  )
    return null
  const maximo = maximoDeTerioformas(temHeroica(dados, 'greater-theriomorphosis') > 0)
  const ativas = dados.mutant.active
  const hp = atualDa(dados, 'hp')
  const custo = custoDeTeriomorfose(hp)
  const manifestar = (id: string) => {
    if (ativas.length >= maximo) return setAviso(`Só ${maximo} terioformas por vez.`)
    if (custo < 1 || hp <= custo) return setAviso('PV insuficiente.')
    mudarDados((d) => ({
      ...perder(d, 'hp', custo),
      mutant: { active: [...d.mutant.active, id] },
    }))
    setAviso(`Manifestou ${terioformaDoCatalogo(id)?.nome}: −${custo} PV.`)
  }
  // Biofagia (em crise, depois de fazer inimigos perderem PV): NP × 5 PV; com a Neurofagoida, mais
  // 4 + o NP de Teriomorfose em PM.
  const slBiofagia = slTotal(dados, 'biophagy')
  const neuro = ativas.includes('neurophagoid')
  const biofagia = () => {
    if (!emCrisis(dados)) return setAviso('A Biofagia só vale em crise.')
    const pv = slBiofagia * 5
    const pm = neuro ? 4 + sl : 0
    mudarDados((d) => ({
      ...recuperar(d, 'hp', pv),
      ...(pm ? recuperar(d, 'mp', pm) : {}),
    }))
    setAviso(`Biofagia: +${pv} PV${pm ? ` e +${pm} PM (Neurofagoida)` : ''}.`)
  }
  const estender = () => {
    if (atualDa(dados, 'mp') < CUSTO_DE_ESTENDER)
      return setAviso(`Falta PM (${CUSTO_DE_ESTENDER}).`)
    mudarDados((d) => ({ ...perder(d, 'mp', CUSTO_DE_ESTENDER), mutant: { extended: true } }))
    setAviso(`As terioformas seguem depois da cena: −${CUSTO_DE_ESTENDER} PM.`)
  }
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="Manifestar uma terioforma custa um terço dos seus PV atuais. Até 2 ao mesmo tempo (3 com Teriomorfose Maior). Acabam no fim da cena, a menos que você pague 10 PM para estendê-las.">
        Terioformas (Mutante)
      </Titulo>
      <span className="fx-pq num">
        Ativas {ativas.length} / {maximo}
        {dados.mutant.extended ? ' · estendidas' : ''} · custo para manifestar: {custo} PV
      </span>
      {formas.map((l) => {
        const t = terioformaDoCatalogo(l.catalog)
        if (!t) return null
        const ligada = ativas.includes(t.id)
        return (
          <div key={l.id} className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <strong>{t.nome}</strong>
              {editavel &&
                (ligada ? (
                  <Botao
                    onClick={() =>
                      mudarDados((d) => ({
                        mutant: { active: d.mutant.active.filter((x) => x !== t.id) },
                      }))
                    }
                  >
                    Encerrar
                  </Botao>
                ) : (
                  <Botao onClick={() => manifestar(t.id)}>Manifestar</Botao>
                ))}
              {ligada && <span className="fx-pq">ativa</span>}
            </div>
            <span className="fx-pq">{t.resumo}</span>
          </div>
        )
      })}
      {editavel && slBiofagia > 0 && (
        <Botao
          titulo="Em crise, depois que um ataque ou feitiço seu faz inimigos perderem PV"
          onClick={biofagia}
        >
          {`Biofagia (+${slBiofagia * 5} PV${neuro ? `, +${4 + sl} PM` : ''})`}
        </Botao>
      )}
      {editavel && ativas.length > 0 && !dados.mutant.extended && (
        <Botao onClick={estender}>{`Estender (${CUSTO_DE_ESTENDER} PM)`}</Botao>
      )}
      {aviso && <span className="fx-pq">{aviso}</span>}
      <Aprendidos tipos={['therioform']} nome="Terioformas aprendidas" />
    </div>
  )
}

/** Os botões de rolar do familiar: ataques (até 2) e feitiços, com os PM do familiar. */
function AcoesDoFamiliar({ npc }: { npc: DadosDoNpc }) {
  const { dados, mudarDados } = useFu()
  const { podeRolar, rolar } = useRolarNaFicha()
  const [dl, setDl] = useState('')
  const perfil = perfilDoFamiliar(dados.level)
  const mpMax = calcularNpc(npc, perfil).mpMax
  const mp = Math.min(mpMax, dados.familiarMp ?? mpMax)
  const ataques = npc.attacks.slice(0, perfil.maxAttacks ?? npc.attacks.length)
  if (!ataques.length && !npc.spells.length) return null
  return (
    <div className="flex flex-col gap-1.5">
      <span className="fx-pq num">
        PM {mp} / {mpMax} · age uma vez por turno, ao custo de uma ação sua
      </span>
      {podeRolar && <CampoDaDL valor={dl} aoMudar={setDl} />}
      <ul className="fu-acoes">
        {ataques.map((a) => (
          <li key={a.id} className="fu-acao">
            <b>{a.name.trim() || 'Ataque'}</b>
            {podeRolar && (
              <Botao
                onClick={async () => {
                  const r = await rolar(ataqueDoFamiliar(npc, dados.level, a, lerDL(dl)))
                  if (r) setDl('')
                }}
              >
                Atacar
              </Botao>
            )}
          </li>
        ))}
        {npc.spells.map((s) => (
          <li key={s.id} className="fu-acao">
            <b>{s.name.trim() || 'Feitiço'}</b>
            <span className="fx-pq">{s.cost} PM</span>
            {podeRolar && (
              <Botao
                desligado={mp < s.cost}
                onClick={async () => {
                  const r = await rolar(feiticoDoFamiliar(npc, dados.level, s, lerDL(dl)))
                  if (!r) return
                  setDl('')
                  mudarDados({ familiarMp: Math.max(0, mp - s.cost) })
                }}
              >
                Lançar
              </Botao>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** O familiar do Diabolist (p. 122): um bloco simples de NPC demônio de nível 5 na ficha do dono. */
function Familiar() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  if (dados.quirk?.catalog !== 'diabolist') return null
  const nivel = dados.level
  const perfil = perfilDoFamiliar(nivel)
  const base = dados.familiar
    ? normalizarNpc(dados.familiar)
    : { ...npcVazio('Familiar'), species: 'demon' as const, level: 5 }
  const npc = { ...base, species: 'demon' as const, level: 5, rank: 'soldier' as const }
  const hpMax = calcularNpc(npc, perfil).hpMax
  const hp = Math.min(hpMax, dados.familiarHp ?? hpMax)
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="NPC demônio de nível 5 que age por você, uma vez por turno, ao custo de uma ação sua. Não sobe de nível; ganha um poder nos níveis 20 e 40 do dono. Sem Iniciativa, no máximo 2 ataques básicos e +3 nos testes de Precisão e de Magia.">
        Familiar (Diabolista)
      </Titulo>
      <span className="fx-pq num">
        PV {hp} / {hpMax} (5 × d{npc.attributes.mig} + {Math.floor(nivel / 2)}, mais os ajustes)
      </span>
      {editavel && (
        <div className="flex flex-wrap gap-1">
          {[-5, -1, 1, 5].map((p) => (
            <Botao
              key={p}
              onClick={() => mudarDados({ familiarHp: Math.max(0, Math.min(hpMax, hp + p)) })}
            >
              {p > 0 ? `+${p}` : String(p)}
            </Botao>
          ))}
        </div>
      )}
      <AcoesDoFamiliar npc={npc} />
      <FichaDeNpc
        dados={npc}
        perfil={perfil}
        editavel={editavel}
        semNivel
        aoMudar={(n) => mudarDados({ familiar: { ...n, species: 'demon', level: 5 } })}
      />
    </div>
  )
}

/** O card do Atlas Techno Fantasy: Esper, Mutant e Pilot. */
export function Techno() {
  const { dados } = useFu()
  const algo =
    slTotal(dados, 'psychic-gifts') > 0 ||
    slTotal(dados, 'theriomorphosis') > 0 ||
    slTotal(dados, 'personal-vehicle') > 0 ||
    !!dados.vehicle.frame ||
    dados.quirk?.catalog === 'diabolist' ||
    dados.learned.some((l) => l.kind === 'gift' || l.kind === 'therioform')
  return (
    <div className="flex flex-col gap-3">
      {!algo && (
        <p className="fx-pq m-0">
          Do Atlas Techno Fantasy. Os Dons Psíquicos do Esper, as terioformas do Mutante e o Veículo
          do Piloto aparecem aqui quando a ficha tem a classe.
        </p>
      )}
      <Psiquico />
      <Teriomorfose />
      <VeiculoPessoal />
      <VeiculoDeGrupo />
      <Familiar />
    </div>
  )
}
