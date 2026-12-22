import { useState } from 'react'
import { Escolha, type OpcaoDaEscolha } from '@/components/comum/Escolha'
import type { TipoDeDano } from '@/lib/api/rolagens'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover } from '../../../componentes/ListaEditavel'
import { ATRIBUTOS, type Atributo, type ModuloDoVeiculo } from '../dados'
import { TIPOS_DE_DANO } from '../equipamento'
import { slTotal } from '../motor'
import { atualDa, perder } from '../regras'
import { sigla } from '../resumoDoItem'
import {
  avisosDoVeiculo,
  custoDaCompressao,
  custoDoConserto,
  custoDoCoracao,
  ESTRUTURAS,
  espacosAtivos,
  INFO_DA_ESTRUTURA,
  lembretesDoVeiculo,
  limiteDeAtivos,
  limiteDeModulos,
  motivoDaMudanca,
  motivoDaTroca,
  motivoParaNaoAtivar,
  MODULOS,
  MODULOS_RAROS,
  moduloDoCatalogo,
  modulosDoPronto,
  NOME_DA_MUDANCA,
  MUDANCAS_DO_MODULO,
  NOME_DO_TAMANHO,
  NOME_DO_TIPO_DE_MODULO,
  resolverModulo,
  tipoDeQualityDoModulo,
  TIPOS_DO_ANTIELEMENTO,
  VEICULOS_PRONTOS,
  type Estrutura,
  type ModuloDeArma,
  type MudancaDoModulo,
} from '../techno/veiculo'
import { useFu } from '../useFu'
import { EscolhaDaQuality } from './ItemRaro'
import { custoEmZenit } from '../natural/comercio'
import { nomeDoCodigo } from '../textos'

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

const opcoesDoCatalogo = (raros: boolean): OpcaoDaEscolha[] =>
  (raros ? MODULOS_RAROS : MODULOS.filter((m) => !m.raro)).map((m) => ({
    valor: m.id,
    rotulo: m.nome,
    grupo: NOME_DO_TIPO_DE_MODULO[m.tipo],
    detalhe: `${m.custo} z`,
  }))

/** Uma linha de módulo: nome, ativar, mão, escolha própria e (arma/armadura) versão rara. */
function LinhaDoModulo({
  m,
  todos,
  np,
  mudar,
  remover,
}: {
  m: ModuloDoVeiculo
  todos: ModuloDoVeiculo[]
  np: number
  mudar: (x: Partial<ModuloDoVeiculo>) => void
  remover: () => void
}) {
  const editavel = useEdicao()
  const { dados } = useFu()
  const [aberto, setAberto] = useState(false)
  const r = resolverModulo(m, np)
  if (!r) return null
  const def = r.def
  const estrutura = dados.vehicle.frame
  const motivo = m.active ? null : motivoParaNaoAtivar(estrutura, todos, m.id)
  const tipoQ = tipoDeQualityDoModulo(def)
  const permiteRaro = !def.raro && (def.tipo === 'weapon' || def.tipo === 'armor') && tipoQ
  const inativosDeArma = todos.filter(
    (x) => !x.active && moduloDoCatalogo(x.catalog)?.tipo === 'weapon',
  )
  const arma = r.arma
  return (
    <li className="flex flex-col gap-1 py-1">
      <div className="flex flex-wrap items-center gap-2">
        <strong>{r.nome}</strong>
        <span className="fx-pq">
          {NOME_DO_TIPO_DE_MODULO[def.tipo]} · {r.custo} z
          {def.tipo === 'support' && def.espacos === 2 ? ' · conta 2' : ''}
        </span>
        {editavel && (
          <>
            <Botao
              desligado={!m.active && !!motivo}
              titulo={motivo ?? undefined}
              onClick={() => mudar({ active: !m.active })}
            >
              {m.active ? 'Desativar' : 'Ativar'}
            </Botao>
            {def.tipo === 'weapon' && !def.escudo && m.active && (
              <Escolha
                rotulo="Mão"
                compacta
                valor={m.hand ?? ''}
                vazia="Mão automática"
                opcoes={[
                  { valor: 'main', rotulo: 'Mão principal' },
                  { valor: 'off', rotulo: 'Mão secundária' },
                ]}
                aoMudar={(v) => mudar({ hand: v === 'main' || v === 'off' ? v : null })}
              />
            )}
            {permiteRaro && (
              <Botao onClick={() => setAberto(!aberto)}>{aberto ? 'Fechar' : 'Versão rara'}</Botao>
            )}
            <BotaoRemover nome={r.nome} onClick={remover} />
          </>
        )}
        {!editavel && m.active && <span className="fx-pq">ativo</span>}
      </div>
      {motivo && !m.active && <span className="fx-pq">Não ativa: {motivo}.</span>}
      <span className="fx-pq">{def.nota}</span>
      {arma && (
        <span className="fx-pq num">
          {sigla(arma.precisao[0])} + {sigla(arma.precisao[1])}
          {arma.bonusDePrecisao ? ` +${arma.bonusDePrecisao}` : ''} · RA + {arma.dano} ·{' '}
          {nomeDoCodigo(arma.tipoDeDano)} · {arma.distancia ? 'distância' : 'corpo a corpo'}
        </span>
      )}
      {def.id === 'anti-element' && editavel && (
        <Escolha
          rotulo="Tipo do Antielemento"
          compacta
          valor={m.option}
          vazia="Escolha o tipo"
          opcoes={TIPOS_DO_ANTIELEMENTO.map((t) => ({ valor: t, rotulo: nomeDoCodigo(t) }))}
          aoMudar={(v) => mudar({ option: v })}
        />
      )}
      {def.id === 'secondary-offense' && editavel && (
        <Escolha
          rotulo="Arma da Ofensiva Secundária"
          compacta
          valor={m.option}
          vazia="Escolha o módulo inativo"
          opcoes={inativosDeArma.map((x) => ({
            valor: x.id,
            rotulo: resolverModulo(x, np)?.nome ?? x.catalog,
          }))}
          aoMudar={(v) => mudar({ option: v })}
        />
      )}
      {aberto && editavel && permiteRaro && (
        <div className="flex flex-col gap-1.5 pl-2">
          {def.tipo === 'weapon' && !def.escudo && (
            <>
              <Escolha
                rotulo="Tipo de dano"
                compacta
                valor={m.rare?.type ?? 'physical'}
                opcoes={TIPOS_DE_DANO.map((t) => ({ valor: t, rotulo: nomeDoCodigo(t) }))}
                aoMudar={(v) =>
                  v &&
                  mudar({
                    rare: {
                      change: 'none',
                      attributes: ['dex', 'ins'],
                      quality: null,
                      ...m.rare,
                      type: v as TipoDeDano,
                    },
                  })
                }
              />
              <Escolha
                rotulo="Mudança"
                compacta
                valor={m.rare?.change ?? 'none'}
                opcoes={MUDANCAS_DO_MODULO.map((c) => ({
                  valor: c,
                  rotulo: NOME_DA_MUDANCA[c],
                  desligada: c !== 'none' && !!motivoDaMudanca(def as ModuloDeArma, c),
                }))}
                aoMudar={(v) =>
                  v &&
                  mudar({
                    rare: {
                      type: 'physical',
                      attributes: ['dex', 'ins'],
                      quality: null,
                      ...m.rare,
                      change: v as MudancaDoModulo,
                    },
                  })
                }
              />
              {m.rare?.change === 'attributes' && (
                <div className="flex gap-2">
                  {[0, 1].map((i) => (
                    <Escolha
                      key={i}
                      rotulo={`Atributo ${i + 1} da Precisão`}
                      compacta
                      valor={m.rare?.attributes[i] ?? 'dex'}
                      opcoes={ATRIBUTOS.map((a) => ({ valor: a, rotulo: sigla(a) }))}
                      aoMudar={(v) => {
                        if (!v || !m.rare) return
                        const par: [Atributo, Atributo] = [...m.rare.attributes]
                        par[i] = v as Atributo
                        mudar({ rare: { ...m.rare, attributes: par } })
                      }}
                    />
                  ))}
                </div>
              )}
            </>
          )}
          <EscolhaDaQuality
            tipo={tipoQ}
            valor={m.rare?.quality ?? null}
            nenhuma="Sem característica"
            aoMudar={(quality) =>
              mudar({
                rare: {
                  type: 'physical',
                  change: 'none',
                  attributes: ['dex', 'ins'],
                  ...m.rare,
                  quality,
                },
              })
            }
          />
          <span className="fx-pq">{r.conta.join(' · ')}</span>
        </div>
      )}
    </li>
  )
}

/** O Veículo Pessoal do Pilot (Atlas Techno Fantasy, p. 64–69 e 158–170). */
export function VeiculoPessoal() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState('')
  const [raros, setRaros] = useState(false)
  const [troca, setTroca] = useState<{ des: string[]; at: string[] } | null>(null)
  const v = dados.vehicle
  const np = slTotal(dados, 'personal-vehicle')
  if (np === 0 && !v.frame && v.modules.length === 0) return null
  const info = v.frame ? INFO_DA_ESTRUTURA[v.frame] : null
  const avisos = avisosDoVeiculo(dados, np, slTotal(dados, 'dual-shieldbearer') > 0)
  const lembretes = v.piloting ? lembretesDoVeiculo(dados) : []
  const mudarModulo = (id: string, x: Partial<ModuloDoVeiculo>) =>
    mudarDados((d) => ({
      vehicle: { modules: d.vehicle.modules.map((m) => (m.id === id ? { ...m, ...x } : m)) },
    }))
  const sl = slTotal(dados, 'flexible-configuration')
  const comprimir = () => {
    const custo = custoDaCompressao(v.frame)
    if (atualDa(dados, 'ip') < custo) return setAviso(`Falta PI (${custo}).`)
    mudarDados((d) => ({ ...perder(d, 'ip', custo), vehicle: { present: true } }))
    setAviso(`Compressão Tecnológica: o veículo apareceu${custo ? ` (−${custo} PI)` : ''}.`)
  }
  const coracao = (efeito: 'damage' | 'shield' | 'status') => {
    const custo = custoDoCoracao(v.frame)
    if (atualDa(dados, 'mp') < custo) return setAviso(`Falta PM (${custo}).`)
    mudarDados((d) => ({
      ...perder(d, 'mp', custo),
      vehicle: { heart: efeito === 'status' ? null : efeito },
    }))
    const n = slTotal(dados, 'heart-in-the-engine') * 2
    setAviso(
      efeito === 'damage'
        ? `Coração no Motor: +${n} no próximo dano do turno.`
        : efeito === 'shield'
          ? `Coração no Motor: −${n} no próximo dano sofrido (antes das afinidades).`
          : 'Coração no Motor: saia de lento ou fraco (tire a condição).',
    )
  }
  const confirmarTroca = () => {
    if (!troca) return
    if (troca.des.length > sl || troca.at.length > sl)
      return setAviso(`Configuração Flexível: no máximo ${sl} troca(s) de cada lado.`)
    const motivo = motivoDaTroca(v.frame, v.modules, troca.des, troca.at)
    if (motivo) return setAviso(motivo)
    mudarDados((d) => ({
      vehicle: {
        modules: d.vehicle.modules.map((m) =>
          troca.des.includes(m.id)
            ? { ...m, active: false }
            : troca.at.includes(m.id)
              ? { ...m, active: true }
              : m,
        ),
      },
    }))
    setTroca(null)
    setAviso('Módulos trocados.')
  }
  const criarDoPronto = (id: string) => {
    const p = VEICULOS_PRONTOS.find((x) => x.id === id)
    if (!p) return
    mudarDados(() => ({
      vehicle: { frame: p.estrutura, modules: modulosDoPronto(p, novoId) },
    }))
  }
  return (
    <div className="flex flex-col gap-2">
      <h4 className="fu-heroicas-titulo">
        Veículo Pessoal (Piloto)
        <DicaInfo texto="Uma estrutura (Exoesqueleto, Mecha ou Montaria) escolhida uma vez e uma coleção de módulos: 1 + 2 × NP no total, até 3 + NP ativos. Pilotando, o módulo de armadura ativo define a Defesa e a Defesa Mágica, os módulos de arma ocupam as mãos e os de suporte dão bônus. O veículo não tem PV: se danificado, o conserto custa 100 × NP zênites." />
      </h4>
      <div className="flex flex-wrap items-center gap-2">
        {np > 0 && <span className="fx-pq num">NP {np}</span>}
        {info && (
          <span className="fx-pq">
            {info.nome} · {info.tamanho} · passageiros: {info.passageiros} · distância{' '}
            {info.distancia}
          </span>
        )}
        {info && (
          <DicaInfo texto={`${info.resumo} ${NOME_DO_TAMANHO[info.tamanho]}. ${info.gratis}`} />
        )}
      </div>
      {editavel && !v.modules.length && (
        <div className="flex flex-wrap items-center gap-2">
          <Escolha
            rotulo="Estrutura"
            compacta
            valor={v.frame ?? ''}
            vazia="Escolha a estrutura"
            opcoes={ESTRUTURAS.map((e: Estrutura) => ({
              valor: e,
              rotulo: INFO_DA_ESTRUTURA[e].nome,
              detalhe: INFO_DA_ESTRUTURA[e].tamanho,
            }))}
            aoMudar={(x) =>
              mudarDados(() => ({
                vehicle: { frame: ESTRUTURAS.find((e) => e === x) ?? null },
              }))
            }
          />
          <Escolha
            rotulo="Criar a partir de exemplo"
            acao
            compacta
            placeholder="Criar a partir de exemplo…"
            valor=""
            opcoes={VEICULOS_PRONTOS.map((p) => ({
              valor: p.id,
              rotulo: p.nome,
              detalhe: `${INFO_DA_ESTRUTURA[p.estrutura].nome} · NP ${p.np}`,
            }))}
            aoMudar={criarDoPronto}
          />
        </div>
      )}
      {v.frame && v.modules.length > 0 && (
        <span className="fx-pq">A estrutura fica travada depois que há módulos.</span>
      )}
      {v.frame && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              disabled={!editavel}
              checked={v.piloting}
              onChange={(e) => mudarDados(() => ({ vehicle: { piloting: e.target.checked } }))}
            />
            <strong>Pilotando</strong>
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              disabled={!editavel}
              checked={v.present}
              onChange={(e) => mudarDados(() => ({ vehicle: { present: e.target.checked } }))}
            />
            Presente na cena
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              disabled={!editavel}
              checked={v.damaged}
              onChange={(e) => mudarDados(() => ({ vehicle: { damaged: e.target.checked } }))}
            />
            Danificado
          </label>
          {editavel && v.damaged && (
            <Botao
              desligado={dados.inventory.zenit < custoEmZenit(dados, custoDoConserto(np))}
              onClick={() => {
                mudarDados((d) => ({
                  inventory: { zenit: d.inventory.zenit - custoEmZenit(d, custoDoConserto(np)) },
                  vehicle: { damaged: false },
                }))
                setAviso(`Consertado (−${custoEmZenit(dados, custoDoConserto(np))} zênites).`)
              }}
            >
              {`Consertar (${custoDoConserto(np)} z)`}
            </Botao>
          )}
        </div>
      )}
      {v.damaged && (
        <span className="fx-pq fu-aviso-pq">
          O veículo só é destruído com a concordância do jogador; senão, fica danificado.
        </span>
      )}
      {v.piloting && (
        <span className="fx-pq">
          Pilotando: a Defesa e a Defesa Mágica vêm do módulo de armadura ativo, as mãos vêm dos
          módulos de arma e os ataques aparecem no card Ataques.
        </span>
      )}
      {editavel && v.frame && slTotal(dados, 'technological-compression') > 0 && !v.present && (
        <Botao onClick={comprimir}>
          {`Compressão Tecnológica (${custoDaCompressao(v.frame)} PI)`}
        </Botao>
      )}
      {editavel && v.piloting && slTotal(dados, 'heart-in-the-engine') > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="fx-pq">Coração no Motor ({custoDoCoracao(v.frame)} PM):</span>
          <Botao onClick={() => coracao('damage')}>Mais dano</Botao>
          <Botao onClick={() => coracao('shield')}>Menos dano sofrido</Botao>
          <Botao onClick={() => coracao('status')}>Sair de lento/fraco</Botao>
          {v.heart && (
            <>
              <span className="fx-pq">
                ativo: {v.heart === 'damage' ? 'mais dano' : 'menos dano sofrido'}
              </span>
              <Botao onClick={() => mudarDados(() => ({ vehicle: { heart: null } }))}>Gasto</Botao>
            </>
          )}
        </div>
      )}
      {v.frame && (
        <>
          <span className="fx-pq num">
            Módulos {v.modules.length}
            {np > 0 ? ` / ${limiteDeModulos(np)}` : ''} · ativos {espacosAtivos(v.modules)}
            {np > 0 ? ` / ${limiteDeAtivos(np)}` : ''}
          </span>
          <ul className="m-0 list-none p-0">
            {v.modules.map((m) => (
              <LinhaDoModulo
                key={m.id}
                m={m}
                todos={v.modules}
                np={np}
                mudar={(x) => mudarModulo(m.id, x)}
                remover={() =>
                  mudarDados((d) => ({
                    vehicle: { modules: d.vehicle.modules.filter((x) => x.id !== m.id) },
                  }))
                }
              />
            ))}
          </ul>
          {editavel && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={raros}
                  onChange={(e) => setRaros(e.target.checked)}
                />
                Exemplos raros
              </label>
              <Escolha
                rotulo="Adicionar módulo"
                acao
                compacta
                placeholder="Adicionar módulo…"
                valor=""
                opcoes={opcoesDoCatalogo(raros)}
                aoMudar={(id) =>
                  id &&
                  mudarDados((d) => ({
                    vehicle: {
                      modules: [
                        ...d.vehicle.modules,
                        {
                          id: novoId(),
                          catalog: id,
                          name: '',
                          active: false,
                          hand: null,
                          option: '',
                          rare: null,
                          notes: '',
                        },
                      ],
                    },
                  }))
                }
              />
            </div>
          )}
          {editavel && sl > 0 && v.piloting && (
            <div className="flex flex-col gap-1">
              {!troca ? (
                <Botao onClick={() => setTroca({ des: [], at: [] })}>
                  {`Trocar módulos (Configuração Flexível, até ${sl})`}
                </Botao>
              ) : (
                <>
                  <span className="fx-pq">
                    Marque até {sl} ativo(s) para desativar e até {sl} inativo(s) para ativar.
                  </span>
                  {v.modules.map((m) => {
                    const lista = m.active ? troca.des : troca.at
                    const marcado = lista.includes(m.id)
                    return (
                      <label key={m.id} className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={marcado}
                          onChange={() => {
                            const prox = marcado
                              ? lista.filter((x) => x !== m.id)
                              : [...lista, m.id]
                            setTroca(m.active ? { ...troca, des: prox } : { ...troca, at: prox })
                          }}
                        />
                        {m.active ? 'Desativar' : 'Ativar'}: {resolverModulo(m, np)?.nome}
                      </label>
                    )
                  })}
                  <div className="flex gap-2">
                    <Botao onClick={confirmarTroca}>Confirmar</Botao>
                    <Botao onClick={() => setTroca(null)}>Cancelar</Botao>
                  </div>
                </>
              )}
            </div>
          )}
          {lembretes.map((l) => (
            <span key={l.nome} className="fx-pq">
              <strong>{l.nome}:</strong> {l.nota}
            </span>
          ))}
          {avisos.map((a) => (
            <span key={a} className="fx-pq fu-aviso-pq">
              {a}
            </span>
          ))}
        </>
      )}
      {aviso && <span className="fx-pq">{aviso}</span>}
    </div>
  )
}
