import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import type { TipoDeDano } from '@/lib/api/rolagens'
import { CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover } from '../../../componentes/ListaEditavel'
import { aprendivelDoCatalogo, ESCALAS, LISTA_APRENDIDA, TONS, VOLUMES } from '../atlas/aprendidos'
import {
  ATRIBUTOS_DO_NEO,
  efeitoDaPeculiaridade,
  PECULIARIDADES,
  peculiaridadeDoCatalogo,
  TIPOS_DO_FANTASMA,
  TIPOS_ELEMENTAIS,
} from '../atlas/peculiaridades'
import { aprendidos, limiteAprendido } from '../atlas/regras'
import { useRegraDoFu } from '../atlas/useRegras'
import {
  EFEITOS_ZERO,
  efeitoZeroDoCatalogo,
  ESTOPINS,
  estopimDoCatalogo,
  rolarAposta,
  sortearNomeDoPoder,
  STATUS_DO_FLAGELO,
  TIPOS_DO_ZERO,
} from '../atlas/zero'
import { NOME_DO_ATLAS } from '../classes'
import { SECOES_DO_RELOGIO_ZERO, type TipoAprendido } from '../dados'
import { BotaoArmaPersonalizada } from './ArmaPersonalizada'
import { slTotal } from '../motor'
import { REGRA_FU } from '../regrasDaMesa'
import { NOME_DO_ATRIBUTO } from '../textos'
import { useFu } from '../useFu'

const PROPRIA = 'propria'

/** Traveling Workshop: só com Gourmet ou Tinkerer. */
const temClasseDaOficina = (d: Parameters<typeof slTotal>[0]) =>
  d.classes.some((c) => c.catalog === 'gourmet' || c.catalog === 'tinkerer')

// ---------------------------------------------------------------- Danças, Símbolos e Versos

const TITULO: Record<TipoAprendido, string> = {
  dance: 'Danças (Dancer)',
  symbol: 'Símbolos (Symbolist)',
  scale: 'Escalas e tons (Chanter)',
  tone: 'Escalas e tons (Chanter)',
  gift: 'Dons Psíquicos (Esper)',
  therioform: 'Terioformas (Mutant)',
}

/** Uma lista aprendida (Danças, Símbolos ou escalas e tons), com o limite pelo SL da Skill. */
export function Aprendidos({ tipos, nome }: { tipos: TipoAprendido[]; nome: string }) {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const limite = limiteAprendido(dados, tipos[0])
  const tem = aprendidos(dados, tipos[0])
  const itens = dados.learned.filter((l) => tipos.includes(l.kind))
  const jaTem = new Set(itens.map((l) => `${l.kind}:${l.catalog}`))
  const opcoes = tipos.flatMap((t) =>
    LISTA_APRENDIDA[t].map((x) => ({
      valor: `${t}:${x.id}`,
      rotulo: x.nome,
      grupo: tipos.length > 1 ? (t === 'scale' ? 'Escalas' : 'Tons') : undefined,
      desligada: jaTem.has(`${t}:${x.id}`),
      detalhe: jaTem.has(`${t}:${x.id}`) ? 'já aprendida' : undefined,
    })),
  )
  return (
    <div className="flex flex-col gap-1.5">
      <h4 className="fu-heroicas-titulo">
        {nome}{' '}
        <span className="fx-pq num" data-aviso={tem > limite || undefined}>
          {tem} / {limite}
        </span>
      </h4>
      {itens.length === 0 && <p className="fx-pq m-0">Nada aprendido ainda.</p>}
      <ul className="fu-skills">
        {itens.map((l) => {
          const a = aprendivelDoCatalogo(l.kind, l.catalog)
          return (
            <li key={l.id} className="fu-skill">
              <span className="fu-skill-nome">
                {a?.nome ?? l.catalog}
                {a && <DicaInfo texto={a.resumo} />}
              </span>
              {editavel && (
                <BotaoRemover
                  nome={a?.nome ?? 'item'}
                  onClick={() =>
                    mudarDados((d) => ({ learned: d.learned.filter((x) => x.id !== l.id) }))
                  }
                />
              )}
            </li>
          )
        })}
      </ul>
      {tem > limite && (
        <span className="fx-pq fu-aviso-pq">Passou do limite do SL ({limite}).</span>
      )}
      {editavel && (
        <Escolha
          rotulo={`Aprender ${nome}`}
          acao
          compacta
          placeholder="Aprender…"
          valor=""
          opcoes={opcoes}
          aoMudar={(v) => {
            const [kind, catalog] = v.split(':') as [TipoAprendido, string]
            if (kind && catalog)
              mudarDados((d) => ({ learned: [...d.learned, { id: novoId(), kind, catalog }] }))
          }}
        />
      )}
    </div>
  )
}

/** O verso montado: volume + escala + tom, com o custo e o efeito. */
function MontarVerso() {
  const { dados } = useFu()
  const [volume, setVolume] = useState('soft')
  const [escala, setEscala] = useState('')
  const [tom, setTom] = useState('')
  const escalas = ESCALAS.filter((e) =>
    dados.learned.some((l) => l.kind === 'scale' && l.catalog === e.id),
  )
  const tons = TONS.filter((t) =>
    dados.learned.some((l) => l.kind === 'tone' && l.catalog === t.id),
  )
  const v = VOLUMES.find((x) => x.id === volume)!
  const e = ESCALAS.find((x) => x.id === escala)
  const t = TONS.find((x) => x.id === tom)
  return (
    <div className="flex flex-col gap-1.5">
      <h4 className="fu-heroicas-titulo">Montar um verso</h4>
      <Escolha
        rotulo="Volume"
        formato="botoes"
        compacta
        valor={volume}
        opcoes={VOLUMES.map((x) => ({ valor: x.id, rotulo: x.nome }))}
        aoMudar={(x) => x && setVolume(x)}
      />
      <div className="fx-row">
        <Escolha
          rotulo="Escala"
          formato="lista"
          compacta
          placeholder="Escala…"
          valor={escala}
          opcoes={escalas.map((x) => ({ valor: x.id, rotulo: x.nome }))}
          aoMudar={setEscala}
        />
        <Escolha
          rotulo="Tom"
          formato="lista"
          compacta
          placeholder="Tom…"
          valor={tom}
          opcoes={tons.map((x) => ({ valor: x.id, rotulo: x.nome }))}
          aoMudar={setTom}
        />
      </div>
      <p className="fx-pq m-0">
        {v.mp} MP · alvos: {v.alvos}.
        {e && t && (
          <>
            {' '}
            {t.nome} em {e.nome}: tipo {e.tipo}, status {e.condicao}, atributo{' '}
            {e.atributo.toUpperCase()}, recupera {e.recupera}. {t.resumo}
          </>
        )}
      </p>
    </div>
  )
}

function PoderesDasClasses() {
  const { dados } = useFu()
  const temDanca =
    limiteAprendido(dados, 'dance') > 0 || dados.learned.some((l) => l.kind === 'dance')
  const temSimbolo =
    limiteAprendido(dados, 'symbol') > 0 || dados.learned.some((l) => l.kind === 'symbol')
  const temVerso =
    limiteAprendido(dados, 'scale') > 0 ||
    dados.learned.some((l) => l.kind === 'scale' || l.kind === 'tone')
  if (!temDanca && !temSimbolo && !temVerso) return null
  return (
    <>
      {temDanca && <Aprendidos tipos={['dance']} nome={TITULO.dance} />}
      {temSimbolo && <Aprendidos tipos={['symbol']} nome={TITULO.symbol} />}
      {temVerso && (
        <>
          <Aprendidos tipos={['scale', 'tone']} nome={TITULO.scale} />
          <MontarVerso />
        </>
      )}
    </>
  )
}

// ---------------------------------------------------------------- Peculiaridade

function Peculiaridade() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const q = dados.quirk
  const p = peculiaridadeDoCatalogo(q?.catalog ?? null)
  const partes = (q?.option ?? '').split(',')
  const mudar = (m: Partial<NonNullable<typeof q>>) =>
    mudarDados((d) => (d.quirk ? { quirk: { ...d.quirk, ...m } } : {}))
  const efeito = q ? efeitoDaPeculiaridade(q.catalog, q.option) : null
  return (
    <div className="flex flex-col gap-1.5">
      <h4 className="fu-heroicas-titulo">Peculiaridade (Quirk)</h4>
      {!q ? (
        <>
          <p className="fx-pq m-0">Uma por PJ, e não se repete no grupo (Atlas, p. 114).</p>
          {editavel && (
            <Escolha
              rotulo="Escolher Peculiaridade"
              acao
              compacta
              placeholder="Escolher Peculiaridade…"
              valor=""
              opcoes={[
                ...PECULIARIDADES.map((x) => ({
                  valor: x.id,
                  rotulo: x.nome,
                  grupo: NOME_DO_ATLAS[x.livro ?? 'high-fantasy'],
                  desligada: x.id === 'traveling-workshop' && !temClasseDaOficina(dados),
                  detalhe:
                    x.id === 'traveling-workshop' && !temClasseDaOficina(dados)
                      ? 'precisa de Gourmet ou Tinkerer'
                      : undefined,
                })),
                { valor: PROPRIA, rotulo: 'Peculiaridade própria (escrever)', grupo: 'Outras' },
              ]}
              aoMudar={(v) => {
                const x = peculiaridadeDoCatalogo(v)
                mudarDados((d) => ({
                  quirk: {
                    id: novoId(),
                    catalog: x?.id ?? null,
                    name: x?.nome ?? '',
                    option: x?.escolha === 'sobrevivente' ? 'martial' : '',
                    notes: '',
                    counter: 0,
                    used: false,
                  },
                  // Reluctant Heir: +1.000 zenit de dinheiro inicial, ao escolher.
                  ...(x?.id === 'reluctant-heir'
                    ? { inventory: { zenit: Math.min(99999999, d.inventory.zenit + 1000) } }
                    : {}),
                }))
              }}
            />
          )}
        </>
      ) : (
        <>
          <div className="fx-row">
            {p ? (
              <span className="fu-skill-nome">
                <b>{p.nome}</b>
                <DicaInfo texto={p.resumo} />
              </span>
            ) : (
              <CampoDeTexto
                className="fu-skill-livre"
                rotulo="Nome da Peculiaridade"
                placeholder="Nome da Peculiaridade"
                valor={q.name}
                maxLength={60}
                aoMudar={(name) => mudar({ name })}
              />
            )}
            {editavel && (
              <BotaoRemover
                nome={q.name || 'Peculiaridade'}
                onClick={() => mudarDados({ quirk: null })}
              />
            )}
          </div>
          {p && <p className="fx-pq m-0">{p.resumo}</p>}
          {editavel && p?.escolha === 'cerne' && (
            <div className="fx-row">
              <Escolha
                rotulo="Tipo a que fica Resistant"
                formato="lista"
                compacta
                placeholder="Resistant a…"
                valor={partes[0] ?? ''}
                opcoes={TIPOS_ELEMENTAIS.map((t) => ({ valor: t, rotulo: t }))}
                aoMudar={(v) => mudar({ option: [v, partes[1] ?? ''].join(',') })}
              />
              <Escolha
                rotulo="Tipo a que fica Vulnerable"
                formato="lista"
                compacta
                placeholder="Vulnerable a…"
                valor={partes[1] ?? ''}
                opcoes={TIPOS_ELEMENTAIS.filter((t) => t !== partes[0]).map((t) => ({
                  valor: t,
                  rotulo: t,
                }))}
                aoMudar={(v) => mudar({ option: [partes[0] ?? '', v].join(',') })}
              />
            </div>
          )}
          {editavel && p?.escolha === 'arboreo' && (
            <div className="fx-row">
              <Escolha
                rotulo="Condição de que fica imune"
                formato="lista"
                compacta
                placeholder="Imune a…"
                valor={partes[0] ?? ''}
                opcoes={['dazed', 'enraged', 'shaken'].map((t) => ({ valor: t, rotulo: t }))}
                aoMudar={(v) => mudar({ option: [v, partes[1] ?? ''].join(',') })}
              />
              <Escolha
                rotulo="Tipo a que fica Vulnerable"
                formato="lista"
                compacta
                placeholder="Vulnerable a…"
                valor={partes[1] ?? ''}
                opcoes={TIPOS_ELEMENTAIS.map((t) => ({ valor: t, rotulo: t }))}
                aoMudar={(v) => mudar({ option: [partes[0] ?? '', v].join(',') })}
              />
            </div>
          )}
          {editavel && p?.escolha === 'sobrevivente' && (
            <Escolha
              rotulo="Benefício do Survivor"
              formato="botoes"
              compacta
              valor={q.option || 'martial'}
              opcoes={[
                { valor: 'martial', rotulo: 'Itens marciais' },
                { valor: 'spell', rotulo: 'Feitiço (elementalista ou espiritualista)' },
                { valor: 'ip', rotulo: '+2 PI máximos' },
              ]}
              aoMudar={(v) => mudar({ option: v })}
            />
          )}
          {editavel && p?.escolha === 'fera' && (
            <div className="flex flex-col gap-0.5">
              <span className="fx-pq">Dois benefícios à escolha:</span>
              {[
                ['weapons', 'Equipar armas personalizadas'],
                ['spell', 'Um feitiço de NPC (VIG + WLP)'],
                ['unarmed', '+6 de dano desarmado (+10 no nível 30)'],
              ].map(([id, rotulo]) => {
                const marcados = q.option ? q.option.split(',') : []
                return (
                  <label key={id} className="fx-row">
                    <input
                      type="checkbox"
                      checked={marcados.includes(id)}
                      disabled={!marcados.includes(id) && marcados.length >= 2}
                      onChange={(e) =>
                        mudar({
                          option: (e.target.checked
                            ? [...marcados, id]
                            : marcados.filter((m) => m !== id)
                          ).join(','),
                        })
                      }
                    />
                    <span>{rotulo}</span>
                  </label>
                )
              })}
              <span className="fx-pq">
                Módulos de arma e armadura: chegam no passo 17 (veículos).
              </span>
            </div>
          )}
          {p?.contador && (
            <label className="fx-row">
              <span className="lb">
                {p.contador.rotulo}
                <DicaInfo texto={p.contador.dica} />
              </span>
              <CampoNumerico
                rotulo={p.contador.rotulo}
                valor={q.counter}
                min={0}
                max={p.contador.max}
                aoMudar={(counter) => mudar({ counter })}
              />
              <span className="fx-pq num">/ {p.contador.max}</span>
              {q.counter >= p.contador.max && (
                <span className="fx-pq fu-aviso-pq">Limite atingido: veja a Peculiaridade.</span>
              )}
            </label>
          )}
          {p?.usoUnico && editavel && (
            <label className="fx-row">
              <input
                type="checkbox"
                checked={q.used}
                onChange={(e) => mudar({ used: e.target.checked })}
              />
              <span>
                {p.usoUnico} ({p.usoUnicoVolta ?? 'volta ao descansar'})
              </span>
            </label>
          )}
          {editavel &&
            (p?.id === 'ancient-weapon' ||
              p?.id === 'enigmatic-relic' ||
              p?.id === 'xiphosymbiosis') && <BotaoArmaPersonalizada />}
          {editavel && p?.escolha === 'neo' && (
            <Escolha
              rotulo="Atributo do Neo-Human"
              formato="botoes"
              compacta
              valor={q.option || 'dex'}
              opcoes={ATRIBUTOS_DO_NEO.map((a) => ({
                valor: a,
                rotulo: NOME_DO_ATRIBUTO[a].sigla,
              }))}
              aoMudar={(v) => mudar({ option: v })}
            />
          )}
          {editavel && p?.escolha === 'fantasma' && (
            <div className="fx-row">
              <Escolha
                rotulo="Primeiro tipo a que fica Resistant"
                formato="lista"
                compacta
                placeholder="Resistant a…"
                valor={partes[0] ?? ''}
                opcoes={TIPOS_DO_FANTASMA.filter((t) => t !== partes[1] && t !== partes[2]).map(
                  (t) => ({ valor: t, rotulo: t }),
                )}
                aoMudar={(v) => mudar({ option: [v, partes[1] ?? '', partes[2] ?? ''].join(',') })}
              />
              <Escolha
                rotulo="Segundo tipo a que fica Resistant"
                formato="lista"
                compacta
                placeholder="Resistant a…"
                valor={partes[1] ?? ''}
                opcoes={TIPOS_DO_FANTASMA.filter((t) => t !== partes[0] && t !== partes[2]).map(
                  (t) => ({ valor: t, rotulo: t }),
                )}
                aoMudar={(v) => mudar({ option: [partes[0] ?? '', v, partes[2] ?? ''].join(',') })}
              />
              <Escolha
                rotulo="Tipo a que fica Vulnerable"
                formato="lista"
                compacta
                placeholder="Vulnerable a…"
                valor={partes[2] ?? ''}
                opcoes={TIPOS_DO_FANTASMA.filter((t) => t !== partes[0] && t !== partes[1]).map(
                  (t) => ({ valor: t, rotulo: t }),
                )}
                aoMudar={(v) => mudar({ option: [partes[0] ?? '', partes[1] ?? '', v].join(',') })}
              />
            </div>
          )}
          {efeito &&
            (Object.keys(efeito.afinidades).length > 0 || efeito.imunidades.length > 0) && (
              <p className="fx-pq m-0">
                No motor:{' '}
                {[
                  ...Object.entries(efeito.afinidades).map(([t, a]) => `${a} a ${t}`),
                  ...efeito.imunidades.map((s) => `imune a ${s}`),
                ].join(' · ')}
                .
              </p>
            )}
          <CampoDeTexto
            className="fu-heroica-nota"
            rotulo="Anotações da Peculiaridade"
            placeholder="Escolhas e detalhes (a hospedeira, a profecia, a ruína…)"
            valor={q.notes}
            maxLength={400}
            aoMudar={(notes) => mudar({ notes })}
          />
        </>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Poder Zero

function PoderZero() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const z = dados.zeroPower
  const [resultado, setResultado] = useState('')
  const mudar = (m: Partial<NonNullable<typeof z>>) =>
    mudarDados((d) => (d.zeroPower ? { zeroPower: { ...d.zeroPower, ...m } } : {}))
  if (!z)
    return (
      <div className="flex flex-col gap-1.5">
        <h4 className="fu-heroicas-titulo">Poder Zero (Zero Power)</h4>
        <p className="fx-pq m-0">
          Um estopim e um efeito por PJ, e um Relógio Zero de {SECOES_DO_RELOGIO_ZERO} seções
          (Atlas, p. 124).
        </p>
        {editavel && (
          <button
            type="button"
            className="fu-botao"
            onClick={() =>
              mudarDados({
                zeroPower: {
                  trigger: '',
                  effect: '',
                  name: '',
                  option: '',
                  notes: '',
                  awakening: false,
                  awakened: false,
                  clock: 0,
                },
              })
            }
          >
            Criar Poder Zero
          </button>
        )}
      </div>
    )
  const estopim = estopimDoCatalogo(z.trigger)
  const efeito = efeitoZeroDoCatalogo(z.effect)
  const partes = z.option.split(',')
  const ativo = !z.awakening || z.awakened
  const ativar = () => {
    setResultado('')
    mudar({ clock: 0 })
  }
  const apostar = (palpite: 'even' | 'odd') => {
    const r = rolarAposta(palpite)
    const efeitos = [
      `Nenhum dado: enche 3 seções do seu Relógio e 1 de cada PJ que vê, e ação extra.`,
      `Um dado: ataque livre com +${r.total} de dano.`,
      `Dois dados: ${30 + Math.floor(dados.level / 2) + r.total} de dano sem tipo a uma criatura que vê.`,
      `Três dados: você e os aliados se livram de todos os status e recuperam (seu valor de Crisis + ${r.total}) HP e MP.`,
    ]
    const i = r.certos
    setResultado(
      `3d6 = ${r.dados.join(' + ')} = ${r.total} (${r.certos} certo${r.certos === 1 ? '' : 's'}). Efeito: ${efeitos[i]}${i > 0 ? ` Ou o anterior: ${efeitos[i - 1]}` : ''}${r.tresIguais ? ' Três dados iguais: ação extra.' : ''}`,
    )
  }
  return (
    <div className="flex flex-col gap-1.5">
      <h4 className="fu-heroicas-titulo">Poder Zero (Zero Power)</h4>
      <div className="fx-row">
        <CampoDeTexto
          className="fu-skill-livre"
          rotulo="Nome do Poder Zero"
          placeholder="Nome do poder"
          valor={z.name}
          maxLength={60}
          aoMudar={(name) => mudar({ name })}
        />
        {editavel && (
          <button
            type="button"
            className="fu-botao"
            onClick={() => mudar({ name: sortearNomeDoPoder() })}
          >
            Sortear nome
          </button>
        )}
        {editavel && (
          <BotaoRemover nome="Poder Zero" onClick={() => mudarDados({ zeroPower: null })} />
        )}
      </div>
      <Escolha
        rotulo="Estopim zero"
        formato="lista"
        compacta
        placeholder="Estopim…"
        valor={z.trigger}
        desligada={!editavel}
        opcoes={ESTOPINS.map((e) => ({ valor: e.id, rotulo: e.nome, detalhe: `${e.secoes} seç.` }))}
        aoMudar={(v) => mudar({ trigger: v })}
      />
      {estopim && <p className="fx-pq m-0">{estopim.resumo}</p>}
      <Escolha
        rotulo="Efeito zero"
        formato="lista"
        compacta
        placeholder="Efeito…"
        valor={z.effect}
        desligada={!editavel}
        opcoes={EFEITOS_ZERO.map((e) => ({ valor: e.id, rotulo: e.nome }))}
        aoMudar={(v) => mudar({ effect: v, option: '' })}
      />
      {efeito && <p className="fx-pq m-0">{efeito.resumo}</p>}
      {editavel && efeito?.escolha === 'elementos' && (
        <div className="fx-row">
          {[0, 1].map((i) => (
            <Escolha
              key={i}
              rotulo={`Tipo de dano ${i + 1}`}
              formato="lista"
              compacta
              placeholder={`Tipo ${i + 1}…`}
              valor={partes[i] ?? ''}
              opcoes={TIPOS_DO_ZERO.map((t: TipoDeDano) => ({ valor: t, rotulo: t }))}
              aoMudar={(v) => {
                const n = [partes[0] ?? '', partes[1] ?? '']
                n[i] = v
                mudar({ option: n.join(',') })
              }}
            />
          ))}
        </div>
      )}
      {editavel && efeito?.escolha === 'flagelo' && (
        <div className="fx-row">
          <Escolha
            rotulo="Tipo de dano"
            formato="lista"
            compacta
            placeholder="Tipo…"
            valor={partes[0] ?? ''}
            opcoes={TIPOS_DO_ZERO.map((t: TipoDeDano) => ({ valor: t, rotulo: t }))}
            aoMudar={(v) => mudar({ option: [v, partes[1] ?? '', partes[2] ?? ''].join(',') })}
          />
          {[1, 2].map((i) => (
            <Escolha
              key={i}
              rotulo={`Condição ${i}`}
              formato="lista"
              compacta
              placeholder={`Condição ${i}…`}
              valor={partes[i] ?? ''}
              opcoes={STATUS_DO_FLAGELO.map((s) => ({ valor: s, rotulo: s }))}
              aoMudar={(v) => {
                const n = [partes[0] ?? '', partes[1] ?? '', partes[2] ?? '']
                n[i] = v
                mudar({ option: n.join(',') })
              }}
            />
          ))}
        </div>
      )}
      {efeito?.escolha && z.option && (
        <p className="fx-pq m-0">
          Escolha gravada: {z.option.split(',').filter(Boolean).join(', ')}.
        </p>
      )}
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={z.awakening}
          disabled={!editavel}
          onChange={(e) => mudar({ awakening: e.target.checked, awakened: false })}
        />
        <span>
          Poder Desperto (variante, p. 130){' '}
          <DicaInfo texto="Você escolhe só o efeito na criação; o poder só existe depois de despertar (a 0 HP, em vez de se render ou sacrificar, ou diante de uma verdade ou fonte de poder). Uma vez por campanha: recupera HP até a Crisis, escolhe o estopim e o Relógio Zero enche na hora, se for em conflito." />
        </span>
      </label>
      {z.awakening && (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={z.awakened}
            disabled={!editavel}
            onChange={(e) =>
              mudar({ awakened: e.target.checked, clock: e.target.checked ? z.clock : 0 })
            }
          />
          <span>Já despertou</span>
        </label>
      )}
      <div className="fx-row" aria-label="Relógio Zero">
        <span className="lb">Relógio Zero</span>
        <span className="num">
          {z.clock} / {SECOES_DO_RELOGIO_ZERO}
        </span>
        {editavel && (
          <>
            <button
              type="button"
              className="fu-sl-bt"
              aria-label="Preencher uma seção do Relógio Zero"
              disabled={!ativo || z.clock >= SECOES_DO_RELOGIO_ZERO}
              onClick={() => mudar({ clock: z.clock + 1 })}
            >
              +
            </button>
            <button
              type="button"
              className="fu-sl-bt"
              aria-label="Apagar uma seção do Relógio Zero"
              disabled={z.clock <= 0}
              onClick={() => mudar({ clock: z.clock - 1 })}
            >
              −
            </button>
            <button
              type="button"
              className="fu-botao"
              disabled={!ativo || z.clock < SECOES_DO_RELOGIO_ZERO}
              title="Ação Skill (uma vez por turno): apaga o Relógio Zero inteiro"
              onClick={ativar}
            >
              Ativar efeito
            </button>
            <CampoNumerico
              className="fu-classe-num"
              rotulo="Seções preenchidas"
              valor={z.clock}
              min={0}
              max={SECOES_DO_RELOGIO_ZERO}
              aoMudar={(clock) => mudar({ clock })}
            />
          </>
        )}
      </div>
      <p className="fx-pq m-0">
        Enche 1 seção a cada Fabula Point gasto para invocar Trait ou Bond e a cada HP perdido
        (menos por conta própria), mais as do estopim. Reinicia no fim da cena (a ficha não conta
        sozinha).
      </p>
      {z.effect === 'gamble' && editavel && (
        <div className="fx-row">
          <button type="button" className="fu-botao" onClick={() => apostar('even')}>
            Apostar par (3d6)
          </button>
          <button type="button" className="fu-botao" onClick={() => apostar('odd')}>
            Apostar ímpar (3d6)
          </button>
        </div>
      )}
      {resultado && (
        <p className="fu-uso m-0" role="status">
          {resultado}
        </p>
      )}
      <CampoDeTexto
        className="fu-heroica-nota"
        rotulo="Anotações do Poder Zero"
        placeholder="Anotações"
        valor={z.notes}
        maxLength={300}
        aoMudar={(notes) => mudar({ notes })}
      />
    </div>
  )
}

// ---------------------------------------------------------------- o card

/** Atlas High Fantasy: Danças, Símbolos e Versos das classes, e (com a regra da mesa) Peculiaridade e Poder Zero. */
export function Atlas() {
  const quirks = useRegraDoFu(REGRA_FU.quirks)
  const zero = useRegraDoFu(REGRA_FU.zeroPowers)
  const { dados } = useFu()
  const classes =
    limiteAprendido(dados, 'dance') +
      limiteAprendido(dados, 'symbol') +
      limiteAprendido(dados, 'scale') >
      0 || dados.learned.length > 0
  if (!classes && !quirks && !zero)
    return (
      <p className="fx-pq m-0">
        Aqui ficam as Danças do Dancer, os Símbolos do Symbolist e os Versos do Chanter (aparecem
        quando a ficha tem essas Skills). O mestre liga a Peculiaridade e o Poder Zero em Regras da
        mesa.
      </p>
    )
  return (
    <div className="flex flex-col gap-3">
      <PoderesDasClasses />
      {quirks && <Peculiaridade />}
      {zero && <PoderZero />}
    </div>
  )
}
