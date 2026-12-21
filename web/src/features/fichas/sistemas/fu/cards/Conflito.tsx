import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Escolha } from '@/components/comum/Escolha'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { TipoDeDano } from '@/lib/api/rolagens'
import { useEdicao } from '../../../componentes/edicao'
import {
  ACOES_DE_CONFLITO,
  afinidadeFinal,
  danoRecebido,
  descansar,
  desfazerSacrificio,
  FABULA_POINTS_DA_RENDICAO,
  fimDaCena,
  fontesDeAfinidade,
  IP_DA_MAGIC_TENT,
  NOME_DA_AFINIDADE,
  podeArmarMagicTent,
  precisaEscolherNoZero,
  receberDano,
  render,
  sacrificar,
  voltarNaProximaCena,
} from '../conflito'
import { AFINIDADES, STATUS, type Afinidade, type Status } from '../dados'
import { ITENS_DE_IP, TIPOS_DE_DANO } from '../equipamento'
import { usarItemDeIp } from '../inventario'
import { imuneAoStatus, lembretesDe, origensDaImunidade, slTotal } from '../motor'
import { MandarEfeito } from './MandarEfeito'
import { efeito as novoEfeito } from '../efeitosRecebidos'
import { atualDa, emCrisis, limiteDaCrisis, maximoDa } from '../regras'
import { NOME_DO_STATUS, nomeDoCodigo, deDano } from '../textos'
import { useFu } from '../useFu'
import { AcoesDasSkills } from './AcoesDasSkills'

const TENDA = ITENS_DE_IP.find((i) => i.id === 'magic-tent')!

/**
 * O conflito na ficha (passo 9): o estado (Crisis, 0 HP com Surrender ou Sacrifice, rendido,
 * sacrificado), o Guard, tomar dano com afinidades e status, as afinidades e imunidades e o descanso.
 */
export function Conflito() {
  const { dados, mudarDados, ficha } = useFu()
  const editavel = useEdicao()
  const [janela, setJanela] = useState<'dano' | 'afinidades' | 'sacrificio' | null>(null)
  const [aviso, setAviso] = useState('')
  const fontes = fontesDeAfinidade(dados)
  const comAfinidade = TIPOS_DE_DANO.flatMap((t) => {
    const a = afinidadeFinal(fontes[t])
    return a
      ? [
          {
            t,
            a,
            origem: fontes[t]
              .map((f) => `${NOME_DA_AFINIDADE[f.afinidade]} · ${f.origem}`)
              .join('; '),
          },
        ]
      : []
  })
  const imunidades = origensDaImunidade(dados)
  const imunes = STATUS.filter((s) => imunidades[s].length)
  const lembretesDoGuard = dados.conflict.guard ? lembretesDe(dados, 'guard') : []
  const fechar = () => setJanela(null)
  const descansou =
    'Descansou: PV, PM e condições. No fim da cena de descanso, crie um Laço, some ou troque uma emoção (p. 91).'

  return (
    <div className="fu-conflito">
      <EstadoDoConflito aoSacrificar={() => setJanela('sacrificio')} />

      {editavel && !dados.conflict.sacrificed && (
        <div className="fu-conflito-bt">
          <button
            type="button"
            className="fu-botao fu-botao-perigo"
            onClick={() => setJanela('dano')}
          >
            Tomar dano…
          </button>
          <button
            type="button"
            className="fu-botao"
            aria-pressed={dados.conflict.guard}
            title="Guarda: até o começo do seu próximo turno"
            onClick={() => mudarDados((d) => ({ conflict: { guard: !d.conflict.guard } }))}
          >
            {dados.conflict.guard ? 'Acabou a Guarda' : 'Fazer Guarda'}
          </button>
        </div>
      )}
      {dados.conflict.guard && (
        <div className="fu-guard" role="status">
          <b>Em Guarda</b> até o começo do seu próximo turno: Resistente a todo dano, +2 nos testes
          opostos e pode cobrir uma criatura dos ataques corpo a corpo.
          {lembretesDoGuard.length > 0 && (
            <ul className="fu-lembretes" aria-label="Lembretes da Guarda">
              {lembretesDoGuard.map((l) => (
                <li key={l.nome} className="fx-pq">
                  <b>{l.nome}:</b> {l.nota}
                </li>
              ))}
            </ul>
          )}
          {/* Efeitos que duram (passo E): Guarda-costas manda Resistente a todo dano ao aliado coberto. */}
          {slTotal(dados, 'bodyguard') > 0 && (
            <MandarEfeito
              quem="aliado"
              efeito={novoEfeito(ficha.name, 'Guarda-costas', {
                temporary: { kind: 'resistAll', attribute: null, value: 0, until: 'turn' },
              })}
            />
          )}
        </div>
      )}

      <div className="fu-afinidades">
        <span className="lb">Afinidades</span>
        {comAfinidade.length ? (
          <ul className="fu-chips" aria-label="Afinidades">
            {comAfinidade.map(({ t, a, origem }) => (
              <li key={t} className={`fu-chip fu-chip-${a}`} title={origem}>
                {nomeDoCodigo(t)}: {NOME_DA_AFINIDADE[a]}
              </li>
            ))}
          </ul>
        ) : (
          <span className="fx-pq">Nenhuma.</span>
        )}
        {imunes.length > 0 && (
          <span className="fx-pq">
            Imune a:{' '}
            {imunes.map((s, i) => (
              <span key={s} title={imunidades[s].join('; ')}>
                {i > 0 && ', '}
                {NOME_DO_STATUS[s].nome}
              </span>
            ))}
          </span>
        )}
        {editavel && (
          <button type="button" className="fu-botao" onClick={() => setJanela('afinidades')}>
            Editar afinidades…
          </button>
        )}
      </div>

      {editavel && (
        <div className="fu-descanso">
          <span className="lb">Descanso</span>
          <div className="fu-conflito-bt">
            <button
              type="button"
              className="fu-botao"
              title="Recupera todo o PV, o PM e as condições (p. 90)"
              onClick={() => {
                mudarDados(descansar(dados))
                setAviso(descansou)
              }}
            >
              Descansar
            </button>
            <button
              type="button"
              className="fu-botao"
              title="Acaba o jardim, os mananciais da cena e o que passou do máximo"
              onClick={() => {
                mudarDados(fimDaCena(dados))
                setAviso('Fim da cena: jardim, mananciais e excesso de PV e PM limpos.')
              }}
            >
              Fim da cena
            </button>
            <button
              type="button"
              className="fu-botao"
              disabled={!podeArmarMagicTent(dados)}
              title={
                podeArmarMagicTent(dados)
                  ? `Gasta ${IP_DA_MAGIC_TENT} PI: o grupo descansa nos ermos`
                  : `Precisa de ${IP_DA_MAGIC_TENT} PI`
              }
              onClick={() => {
                mudarDados((d) => usarItemDeIp(d, TENDA, true))
                setAviso(`Barraca Mágica: −${IP_DA_MAGIC_TENT} PI. ${descansou}`)
              }}
            >
              Barraca Mágica ({IP_DA_MAGIC_TENT} PI)
            </button>
          </div>
          <span className="fx-pq">
            Nos ermos: Barraca Mágica, abrigo amigo ou lugar seguro. Na cidade: estalagem ou abrigo
            amigo.
          </span>
        </div>
      )}
      {aviso && (
        <p className="fu-uso m-0" role="status">
          {aviso}
        </p>
      )}

      <Modal
        aberto={janela === 'dano'}
        onFechar={fechar}
        rotuloId="fu-dano-t"
        className="max-w-[560px]"
      >
        {janela === 'dano' && (
          <JanelaDeDano
            onFechar={(texto) => {
              fechar()
              if (texto) setAviso(texto)
            }}
          />
        )}
      </Modal>
      <Modal
        aberto={janela === 'afinidades'}
        onFechar={fechar}
        rotuloId="fu-afin-t"
        className="max-w-[600px]"
      >
        {janela === 'afinidades' && <JanelaDeAfinidades onFechar={fechar} />}
      </Modal>
      <Modal
        aberto={janela === 'sacrificio'}
        onFechar={fechar}
        rotuloId="fu-sacr-t"
        className="max-w-[520px]"
      >
        {janela === 'sacrificio' && <JanelaDeSacrificio onFechar={fechar} />}
      </Modal>
    </div>
  )
}

/** O aviso do estado: sacrificado, rendido, 0 HP (escolha) ou Crisis. */
function EstadoDoConflito({ aoSacrificar }: { aoSacrificar: () => void }) {
  const { dados, mudarDados, ficha } = useFu()
  const editavel = useEdicao()
  if (dados.conflict.sacrificed)
    return (
      <div className="fu-estado fu-estado-fim" role="status">
        <b>Sacrificado.</b> O personagem deu a vida num feito heroico e, em geral, não volta (p.
        88).
        {editavel && (
          <button
            type="button"
            className="fu-botao"
            onClick={() => mudarDados(desfazerSacrificio())}
          >
            Desfazer
          </button>
        )}
      </div>
    )
  if (dados.conflict.surrendered)
    return (
      <div className="fu-estado" role="status">
        <b>Rendido.</b> Inconsciente e fora do conflito até a próxima cena; o mestre pode impor uma
        consequência (p. 89).
        {editavel && (
          <button
            type="button"
            className="fu-botao"
            title={`Recupera a consciência e fica com ${limiteDaCrisis(dados)} PV (crise)`}
            onClick={() => mudarDados(voltarNaProximaCena(dados))}
          >
            Próxima cena
          </button>
        )}
      </div>
    )
  // Surrender e Sacrifice são dos personagens de jogador (p. 88); NPCs seguem as regras deles.
  if (ficha.isNpc && atualDa(dados, 'hp') === 0)
    return (
      <div className="fu-estado fu-estado-zero" role="status">
        <b>0 PV.</b> O mestre decide o destino do NPC.
      </div>
    )
  if (precisaEscolherNoZero(dados))
    return (
      <div className="fu-estado fu-estado-zero" role="alert">
        <b>0 PV: rendição ou sacrifício.</b>
        {editavel ? (
          <span className="fu-conflito-bt">
            <button type="button" className="fu-botao" onClick={() => mudarDados(render(dados))}>
              Rendição (+{FABULA_POINTS_DA_RENDICAO} Pontos de Fabula)
            </button>
            <button type="button" className="fu-botao fu-botao-perigo" onClick={aoSacrificar}>
              Sacrifício…
            </button>
          </span>
        ) : (
          <span className="fx-pq">O jogador escolhe.</span>
        )}
      </div>
    )
  if (emCrisis(dados))
    return (
      <div className="fu-estado fu-estado-crisis" role="status">
        <span className="fu-crisis">Crise</span> {atualDa(dados, 'hp')} PV, metade do máximo ou
        menos.
      </div>
    )
  return null
}

function JanelaDeSacrificio({ onFechar }: { onFechar: () => void }) {
  const { mudarDados } = useFu()
  return (
    <AreaDeRolagem>
      <div className="flex flex-col gap-3.5 p-7 max-lg:p-5">
        <h2 id="fu-sacr-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          Sacrifício
        </h2>
        <p className="m-0">
          O personagem dá a vida para fazer algo impossível, narrado com o mestre. Só vale com pelo
          menos duas destas (p. 88):
        </p>
        <ul className="m-0 flex flex-col gap-1 pl-5">
          <li>Um vilão está em cena.</li>
          <li>O sacrifício ajuda alguém com quem você tem um Laço.</li>
          <li>Você acredita que o sacrifício torna o mundo melhor.</li>
        </ul>
        <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
          <Button type="button" onClick={onFechar}>
            CANCELAR
          </Button>
          <Button
            type="button"
            onClick={() => {
              mudarDados(sacrificar())
              onFechar()
            }}
          >
            SACRIFICAR
          </Button>
        </div>
      </div>
    </AreaDeRolagem>
  )
}

/** Tomar dano (com tipo e afinidade) e os status do efeito. */
function JanelaDeDano({ onFechar }: { onFechar: (aviso?: string) => void }) {
  const { dados, mudarDados } = useFu()
  const [valor, setValor] = useState(0)
  const [tipo, setTipo] = useState<TipoDeDano>('physical')
  const [ignora, setIgnora] = useState(false)
  const [semTipo, setSemTipo] = useState(false)
  const [status, setStatus] = useState<Status[]>([])
  const r = danoRecebido(dados, valor, tipo, ignora, semTipo)
  const hp = atualDa(dados, 'hp')
  const depois = Math.max(0, hp - r.perde)
  const alternar = (s: Status) =>
    setStatus((l) => (l.includes(s) ? l.filter((x) => x !== s) : [...l, s]))
  const nada = valor <= 0 && !status.length
  return (
    <AreaDeRolagem>
      <form
        className="flex flex-col gap-3.5 p-7 max-lg:p-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (nada) return
          mudarDados((d) =>
            receberDano(d, valor, tipo, { ignorarResistance: ignora, semTipo, status }),
          )
          const st = status.filter((s) => !imuneAoStatus(dados, s))
          onFechar(
            [
              valor > 0
                ? `${valor} de dano ${semTipo ? 'sem tipo' : deDano(tipo)}: ${r.conta}.`
                : '',
              st.length ? `Ficou ${st.map((s) => NOME_DO_STATUS[s].nome).join(', ')}.` : '',
              r.perde > 0 && slTotal(dados, 'painful-lessons') > 0
                ? 'Lição Dolorosa: estude quem feriu você no card Estudar.'
                : '',
            ]
              .filter(Boolean)
              .join(' '),
          )
        }}
      >
        <h2 id="fu-dano-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          Tomar dano
        </h2>
        <p className="m-0 text-muted-foreground">
          O dano do ataque ou do feitiço e o tipo; a ficha aplica a afinidade (p. 68). As condições
          do efeito entram juntas.
        </p>
        <label className="flex items-center gap-3">
          <span className="text-muted-foreground">Dano</span>
          <input
            className="ed w-24 text-center font-bold num"
            inputMode="numeric"
            aria-label="Dano recebido"
            value={valor}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setValor(Number(e.target.value.replace(/\D/g, '').slice(0, 4)) || 0)}
          />
        </label>
        <span className="text-muted-foreground">Tipo</span>
        <Escolha
          rotulo="Tipo de dano"
          formato="botoes"
          compacta
          valor={tipo}
          opcoes={TIPOS_DE_DANO.map((t) => ({ valor: t, rotulo: nomeDoCodigo(t) }))}
          aoMudar={(t) => t && setTipo(t as TipoDeDano)}
        />
        <button
          type="button"
          className="fu-status-bt self-start"
          aria-pressed={ignora}
          title="Perfuradora e outros efeitos que ignoram Resistência"
          onClick={() => setIgnora((v) => !v)}
        >
          O dano ignora Resistência
        </button>
        <button
          type="button"
          className="fu-status-bt self-start"
          aria-pressed={semTipo}
          title="Ataque de quem tem o Arcano da Espada fundido (p. 181): o dano não tem tipo"
          onClick={() => setSemTipo((v) => !v)}
        >
          Dano sem tipo (afinidades não contam)
        </button>
        <span className="text-muted-foreground">Condições do efeito</span>
        <div className="fu-status" role="group" aria-label="Condições do efeito">
          {STATUS.map((s) => {
            const imune = imuneAoStatus(dados, s)
            return (
              <button
                key={s}
                type="button"
                className="fu-status-bt"
                aria-pressed={status.includes(s) && !imune}
                disabled={imune}
                title={imune ? 'Imune' : NOME_DO_STATUS[s].dica}
                onClick={() => alternar(s)}
              >
                {NOME_DO_STATUS[s].nome}
                {imune && <span className="fu-status-attr">imune</span>}
              </button>
            )
          })}
        </div>
        {valor > 0 && (
          <p className="m-0" role="status">
            {r.conta}. PV <b className="num">{hp}</b> →{' '}
            <b className="num">
              {r.perde < 0 ? Math.min(hp - r.perde, maximoDa(dados, 'hp')) : depois}
            </b>
            {r.perde >= 0 && depois === 0 && !dados.conflict.surrendered && ' (0 PV)'}
          </p>
        )}
        <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
          <Button type="button" onClick={() => onFechar()}>
            CANCELAR
          </Button>
          <Button type="submit" disabled={nada}>
            APLICAR
          </Button>
        </div>
      </form>
    </AreaDeRolagem>
  )
}

/** As afinidades e imunidades escritas à mão, com as que o motor já soma. */
function JanelaDeAfinidades({ onFechar }: { onFechar: () => void }) {
  const { dados, mudarDados } = useFu()
  const fontes = fontesDeAfinidade(dados)
  const imunidades = origensDaImunidade(dados)
  const automaticas = (t: TipoDeDano) => fontes[t].filter((f) => f.origem !== 'escrita na ficha')
  return (
    <AreaDeRolagem>
      <div className="flex flex-col gap-3.5 p-7 max-lg:p-5">
        <h2 id="fu-afin-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          Afinidades
        </h2>
        <p className="m-0 text-muted-foreground">
          A ficha já soma os itens raros equipados, o Arcano fundido, o Sangue das Trevas em crise e
          a Guarda. Escreva aqui as outras (item com efeito próprio, feitiço, decisão do mestre).
          Absorção vence todas; Imune vence Resistente e Vulnerável; Resistente e Vulnerável se
          anulam.
        </p>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {TIPOS_DE_DANO.map((t) => {
            const auto = automaticas(t)
            return (
              <li key={t} className="flex flex-col gap-1">
                <b>{nomeDoCodigo(t)}</b>
                <Escolha
                  rotulo={`Afinidade a ${nomeDoCodigo(t)}`}
                  formato="botoes"
                  compacta
                  desmarcavel
                  valor={dados.affinities[t] ?? ''}
                  opcoes={AFINIDADES.map((a) => ({ valor: a, rotulo: NOME_DA_AFINIDADE[a] }))}
                  aoMudar={(v) =>
                    mudarDados({ affinities: { [t]: (v || null) as Afinidade | null } })
                  }
                />
                {auto.length > 0 && (
                  <span className="fx-pq">
                    Pela ficha:{' '}
                    {auto.map((f) => `${NOME_DA_AFINIDADE[f.afinidade]} (${f.origem})`).join(', ')}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
        <span className="text-muted-foreground">Imune a condições</span>
        <div className="fu-status" role="group" aria-label="Imunidades a condições escritas">
          {STATUS.map((s) => {
            const outras = imunidades[s].filter((o) => o !== 'escrita na ficha')
            return (
              <button
                key={s}
                type="button"
                className="fu-status-bt"
                aria-pressed={dados.statusImmunities[s]}
                title={outras.length ? `Pela ficha: ${outras.join('; ')}` : NOME_DO_STATUS[s].dica}
                onClick={() =>
                  mudarDados((d) => ({ statusImmunities: { [s]: !d.statusImmunities[s] } }))
                }
              >
                {NOME_DO_STATUS[s].nome}
                {outras.length > 0 && <span className="fu-status-attr">pela ficha</span>}
              </button>
            )
          })}
        </div>
        <div className="mt-2 flex justify-end">
          <Button type="button" onClick={onFechar}>
            FECHAR
          </Button>
        </div>
      </div>
    </AreaDeRolagem>
  )
}

/** As ações do turno, como lembrete (p. 66–73); o Guard liga e desliga daqui também. */
export function AcoesDoConflito() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  return (
    <div className="flex flex-col gap-3">
      <AcoesDasSkills />
      <ul className="fu-acoes">
        {ACOES_DE_CONFLITO.map((a) => (
          <li key={a.id} className="fu-acao">
            <b>{a.nome}</b>
            <span className="fx-pq">{a.resumo}</span>
            {a.id === 'guard' && editavel && !dados.conflict.sacrificed && (
              <button
                type="button"
                className="fu-botao self-start"
                aria-pressed={dados.conflict.guard}
                onClick={() => mudarDados((d) => ({ conflict: { guard: !d.conflict.guard } }))}
              >
                {dados.conflict.guard ? 'Acabou a Guarda' : 'Fazer Guarda'}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
