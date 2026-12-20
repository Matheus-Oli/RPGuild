import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { avisar } from '@/lib/avisos'
import {
  apagarEsfera,
  criarEsfera,
  guardarEsfera,
  pegarEsfera,
  useBauDeTecnosferas,
} from '@/lib/api/tecnosferas'
import { mensagemDoErro } from '../natural/pedidos'
import { CampoDeTexto } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover } from '../../../componentes/ListaEditavel'
import { useClasseExtraDeTecnosferas, useModoDeTecnosferas } from '../atlas/useRegras'
import { CLASSES, classeDoCatalogo } from '../classes'
import { ESPACOS_DE_TECNOSFERA, type EspacoDeTecnosfera } from '../dados'
import { HEROICAS } from '../heroicas'
import { itensEquipados } from '../motor'
import { useFu } from '../useFu'
import { HOPLOSFERAS, hoplosferaDoCatalogo } from '../techno/hoplosferas'
import {
  avisosDasTecnosferas,
  classeDeMnemosferaLiberada,
  CLASSES_RECOMENDADAS,
  DICA_DO_MODO,
  ESPACOS,
  limiteDeIntegradas,
  mnemosferasIntegradas,
  NIVEL_DA_MNEMOSFERA_DOMINADA,
  nivelDaMnemosfera,
  nomeDaClasseDaMnemosfera,
  perfilDoModo,
  restringeEquipamento,
  ROTULO_DO_MODO,
  skillDaMnemosfera,
  temHoplosferas,
  temMnemosferas,
  valorDaMnemosfera,
} from '../techno/tecnosferas'

const Botao = ({
  children,
  onClick,
  desligado,
}: {
  children: string
  onClick: () => void
  desligado?: boolean
}) => (
  <button type="button" className="fu-botao" disabled={desligado} onClick={onClick}>
    {children}
  </button>
)

const Titulo = ({ children, dica }: { children: string; dica?: string }) => (
  <h4 className="fu-heroicas-titulo">
    {children}
    {dica && <DicaInfo texto={dica} />}
  </h4>
)

// ---------------------------------------------------------------- mnemosferas

function Mnemosferas() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const extra = useClasseExtraDeTecnosferas()
  const lista = dados.technospheres.mnemospheres
  const classes = CLASSES.filter((c) => classeDeMnemosferaLiberada(c.id, extra))
  const mexer = (id: string, f: (m: (typeof lista)[number]) => Partial<(typeof lista)[number]>) =>
    mudarDados((d) => ({
      technospheres: {
        mnemospheres: d.technospheres.mnemospheres.map((m) =>
          m.id === id ? { ...m, ...f(m) } : m,
        ),
      },
    }))
  return (
    <div className="flex flex-col gap-2">
      <Titulo dica="Uma mnemosfera guarda até 5 níveis de poderes de uma classe. Encaixada num item equipado (ou integrada ao personagem), dá o SL dos poderes a quem a usa. Dominada (nível 5), traz uma Heroic Skill. A classe vem da lista recomendada do livro, mais a que o mestre liberar.">
        Mnemosferas
      </Titulo>
      {lista.length === 0 && <p className="fx-pq m-0">Nenhuma mnemosfera.</p>}
      {lista.map((m) => {
        const nivel = nivelDaMnemosfera(m)
        const classe = classeDoCatalogo(m.classCatalog)
        const poderes = (classe?.skills ?? []).filter(
          (s) => skillDaMnemosfera(s.id) && !m.skills.some((x) => x.catalog === s.id),
        )
        return (
          <div key={m.id} className="flex flex-col gap-1 border-b border-dashed pb-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <CampoDeTexto
                rotulo="Nome da mnemosfera"
                placeholder="Nome"
                valor={m.name}
                aoMudar={(v) => mexer(m.id, () => ({ name: v }))}
              />
              <span
                className="fx-pq num"
                data-aviso={nivel > NIVEL_DA_MNEMOSFERA_DOMINADA || undefined}
              >
                {nomeDaClasseDaMnemosfera(m)} · nível {nivel}/{NIVEL_DA_MNEMOSFERA_DOMINADA} ·{' '}
                {valorDaMnemosfera(m)} z
              </span>
              {editavel && (
                <BotaoRemover
                  nome={m.name || 'mnemosfera'}
                  onClick={() =>
                    mudarDados((d) => {
                      const slots = Object.fromEntries(
                        Object.entries(d.technospheres.slots).map(([k, v]) => [
                          k,
                          { ...v, spheres: v.spheres.filter((s) => s !== m.id) },
                        ]),
                      )
                      return {
                        technospheres: {
                          mnemospheres: d.technospheres.mnemospheres.filter((x) => x.id !== m.id),
                          integrated: d.technospheres.integrated.filter((x) => x !== m.id),
                          slots,
                        },
                      }
                    })
                  }
                />
              )}
            </div>
            {editavel && !m.classCatalog && (
              <Escolha
                rotulo="Classe da mnemosfera"
                acao
                compacta
                placeholder="Escolher a classe…"
                valor=""
                opcoes={classes.map((c) => ({ valor: c.id, rotulo: c.nome }))}
                aoMudar={(v) => mexer(m.id, () => ({ classCatalog: v }))}
              />
            )}
            {m.skills.map((s) => {
              const sk = classe?.skills.find((x) => x.id === s.catalog)
              return (
                <div key={s.catalog} className="flex items-center gap-2">
                  <span>
                    {sk?.nome ?? s.catalog} · SL {s.level}
                  </span>
                  {sk && <DicaInfo texto={sk.resumo} />}
                  {editavel && (
                    <>
                      <Botao
                        onClick={() =>
                          mexer(m.id, (x) => ({
                            skills:
                              s.level <= 1
                                ? x.skills.filter((y) => y.catalog !== s.catalog)
                                : x.skills.map((y) =>
                                    y.catalog === s.catalog ? { ...y, level: y.level - 1 } : y,
                                  ),
                          }))
                        }
                      >
                        −
                      </Botao>
                      <Botao
                        desligado={
                          nivel >= NIVEL_DA_MNEMOSFERA_DOMINADA || s.level >= (sk?.maximo ?? 1)
                        }
                        onClick={() =>
                          mexer(m.id, (x) => ({
                            skills: x.skills.map((y) =>
                              y.catalog === s.catalog ? { ...y, level: y.level + 1 } : y,
                            ),
                          }))
                        }
                      >
                        +
                      </Botao>
                    </>
                  )}
                </div>
              )
            })}
            {editavel && classe && nivel < NIVEL_DA_MNEMOSFERA_DOMINADA && poderes.length > 0 && (
              <Escolha
                rotulo="Adicionar poder"
                acao
                compacta
                placeholder="Adicionar poder…"
                valor=""
                opcoes={poderes.map((s) => ({ valor: s.id, rotulo: s.nome }))}
                aoMudar={(v) =>
                  mexer(m.id, (x) => ({ skills: [...x.skills, { catalog: v, level: 1 }] }))
                }
              />
            )}
            {nivel >= NIVEL_DA_MNEMOSFERA_DOMINADA && (
              <Escolha
                rotulo="Heroic Skill da mnemosfera"
                compacta
                placeholder="Heroic Skill…"
                valor={m.heroic ?? ''}
                opcoes={HEROICAS.map((h) => ({ valor: h.id, rotulo: h.nome }))}
                aoMudar={(v) => mexer(m.id, () => ({ heroic: v || null }))}
              />
            )}
          </div>
        )
      })}
      {editavel && (
        <Botao
          onClick={() =>
            mudarDados((d) => ({
              technospheres: {
                mnemospheres: [
                  ...d.technospheres.mnemospheres,
                  {
                    id: novoId(),
                    name: '',
                    classCatalog: null,
                    skills: [],
                    heroic: null,
                    notes: '',
                  },
                ],
              },
            }))
          }
        >
          + Mnemosfera
        </Botao>
      )}
      <p className="fx-pq m-0">
        Classes liberadas: {CLASSES_RECOMENDADAS.length}
        {extra ? ` + ${classeDoCatalogo(extra)?.nome ?? extra}` : ''}.
      </p>
    </div>
  )
}

// ---------------------------------------------------------------- hoplosferas

function Hoplosferas() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const lista = dados.technospheres.hoplospheres
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="Uma hoplosfera dá um efeito ao item onde está encaixada. Esferas iguais no mesmo item coagulam e ficam mais fortes.">
        Hoplosferas
      </Titulo>
      {lista.length === 0 && <p className="fx-pq m-0">Nenhuma hoplosfera.</p>}
      {lista.map((h) => {
        const e = hoplosferaDoCatalogo(h.catalog)
        return (
          <div key={h.id} className="flex flex-wrap items-center gap-2">
            <strong>{e?.livro ?? e?.nome ?? h.catalog}</strong>
            {e && <DicaInfo texto={`${e.resumo}${e.coag ? ` Coagulação: ${e.coag}` : ''}`} />}
            {e?.soArma && <span className="fx-pq">só em arma</span>}
            {editavel && (
              <BotaoRemover
                nome={e?.nome ?? 'hoplosfera'}
                onClick={() =>
                  mudarDados((d) => ({
                    technospheres: {
                      hoplospheres: d.technospheres.hoplospheres.filter((x) => x.id !== h.id),
                      slots: Object.fromEntries(
                        Object.entries(d.technospheres.slots).map(([k, v]) => [
                          k,
                          { ...v, spheres: v.spheres.filter((s) => s !== h.id) },
                        ]),
                      ),
                    },
                  }))
                }
              />
            )}
          </div>
        )
      })}
      {editavel && (
        <Escolha
          rotulo="Adicionar hoplosfera"
          acao
          compacta
          placeholder="Adicionar hoplosfera…"
          valor=""
          opcoes={HOPLOSFERAS.map((h) => ({
            valor: h.id,
            rotulo: `${h.d66} · ${h.livro}`,
          }))}
          aoMudar={(v) =>
            mudarDados((d) => ({
              technospheres: {
                hoplospheres: [
                  ...d.technospheres.hoplospheres,
                  { id: novoId(), catalog: v, notes: '' },
                ],
              },
            }))
          }
        />
      )}
    </div>
  )
}

// ---------------------------------------------------------------- itens com espaço

function Encaixes({ mnemo, hoplo }: { mnemo: boolean; hoplo: boolean }) {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const t = dados.technospheres
  const itens = dados.inventory.items.filter((i) => i.kind === 'weapon' || i.kind === 'armor')
  const esferas = [
    ...(mnemo ? t.mnemospheres.map((m) => ({ id: m.id, rotulo: m.name || 'Mnemosfera' })) : []),
    ...(hoplo
      ? t.hoplospheres.map((h) => ({
          id: h.id,
          rotulo: hoplosferaDoCatalogo(h.catalog)?.livro ?? h.catalog,
        }))
      : []),
  ]
  const gravar = (item: string, parte: Partial<{ space: EspacoDeTecnosfera; spheres: string[] }>) =>
    mudarDados((d) => ({
      technospheres: {
        slots: {
          ...d.technospheres.slots,
          [item]: {
            space: d.technospheres.slots[item]?.space ?? 'alpha',
            spheres: d.technospheres.slots[item]?.spheres ?? [],
            ...parte,
          },
        },
      },
    }))
  if (itens.length === 0)
    return <p className="fx-pq m-0">Sem armas ou armaduras no inventário para encaixar esferas.</p>
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="Cada arma ou armadura tem um espaço (α, β, γ ou δ) com um número de lugares para tecnosferas. O δ é só de armas.">
        Encaixes nos itens
      </Titulo>
      {itens.map((it) => {
        const slot = t.slots[it.id]
        const espaco = slot?.space ?? 'alpha'
        const nas = slot?.spheres ?? []
        const livres = esferas.filter(
          (e) =>
            !nas.includes(e.id) &&
            !Object.entries(t.slots).some(([k, v]) => k !== it.id && v.spheres.includes(e.id)),
        )
        return (
          <div key={it.id} className="flex flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <strong>{it.name || 'Item'}</strong>
              <Escolha
                rotulo={`Espaço de ${it.name || 'item'}`}
                compacta
                valor={espaco}
                opcoes={ESPACOS_DE_TECNOSFERA.map((e) => ({
                  valor: e,
                  rotulo: `${ESPACOS[e].rotulo} (${ESPACOS[e].espacos})`,
                  desligada: ESPACOS[e].soArma && it.kind !== 'weapon',
                }))}
                aoMudar={(v) => editavel && gravar(it.id, { space: v as EspacoDeTecnosfera })}
              />
              {editavel && livres.length > 0 && (
                <Escolha
                  rotulo="Encaixar"
                  acao
                  compacta
                  placeholder="Encaixar…"
                  valor=""
                  opcoes={livres.map((e) => ({ valor: e.id, rotulo: e.rotulo }))}
                  aoMudar={(v) => gravar(it.id, { spheres: [...nas, v] })}
                />
              )}
            </div>
            {nas.map((sid) => (
              <div key={sid} className="flex items-center gap-2 pl-3">
                <span>{esferas.find((e) => e.id === sid)?.rotulo ?? 'esfera removida'}</span>
                {editavel && (
                  <Botao onClick={() => gravar(it.id, { spheres: nas.filter((x) => x !== sid) })}>
                    Tirar
                  </Botao>
                )}
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------- integradas

function Integradas() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const t = dados.technospheres
  const limite = limiteDeIntegradas(dados.level)
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="Neste modo as mnemosferas se integram ao personagem, sem item. O limite é 1 + 1 a cada 15 níveis.">
        Mnemosferas integradas
      </Titulo>
      <span className="fx-pq num" data-aviso={t.integrated.length > limite || undefined}>
        {t.integrated.length} / {limite}
      </span>
      {t.mnemospheres.map((m) => {
        const dentro = t.integrated.includes(m.id)
        return (
          <label key={m.id} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={dentro}
              disabled={!editavel}
              onChange={() =>
                mudarDados((d) => ({
                  technospheres: {
                    integrated: dentro
                      ? d.technospheres.integrated.filter((x) => x !== m.id)
                      : [...d.technospheres.integrated, m.id],
                  },
                }))
              }
            />
            {m.name || 'Mnemosfera'}
          </label>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------- baú do grupo

/** O baú do grupo: o mestre guarda esferas; cada jogador pega e devolve as dele. */
function Bau() {
  const { dados, ficha, mestre, naCriacao } = useFu()
  const editavel = useEdicao()
  const campanhaId = ficha.campaignId
  const bau = useBauDeTecnosferas(campanhaId)
  const [ocupado, setOcupado] = useState(false)
  const executar = async (acao: () => Promise<unknown>, falha: string) => {
    setOcupado(true)
    try {
      await acao()
    } catch (e) {
      avisar(mensagemDoErro(e, falha), 'erro')
    } finally {
      setOcupado(false)
    }
  }
  const t = dados.technospheres
  const podeMexer = !naCriacao && (editavel || mestre)
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="O baú é do grupo todo. O mestre guarda aqui as tecnosferas que o grupo achou; cada jogador pega as que quiser para a própria ficha e devolve as que não usa mais.">
        Baú do grupo
      </Titulo>
      {bau.data?.length === 0 && <p className="fx-pq m-0">O baú está vazio.</p>}
      {bau.data?.map((e) => (
        <div key={e.id} className="flex flex-wrap items-center gap-2">
          <strong>
            {e.kind === 'hoplosphere'
              ? (hoplosferaDoCatalogo(String(e.data.catalog ?? ''))?.livro ?? e.name)
              : e.name}
          </strong>
          <span className="fx-pq">{e.kind === 'hoplosphere' ? 'hoplosfera' : 'mnemosfera'}</span>
          {podeMexer && (
            <Botao
              desligado={ocupado}
              onClick={() =>
                void executar(
                  () => pegarEsfera(campanhaId, e.id, ficha.id),
                  'Não deu para pegar a tecnosfera.',
                )
              }
            >
              Pegar
            </Botao>
          )}
          {mestre && (
            <BotaoRemover
              nome={e.name}
              onClick={() =>
                void executar(
                  () => apagarEsfera(campanhaId, e.id),
                  'Não deu para apagar a tecnosfera.',
                )
              }
            />
          )}
        </div>
      ))}
      {podeMexer && [...t.mnemospheres, ...t.hoplospheres].length > 0 && (
        <Escolha
          rotulo="Guardar no baú"
          acao
          compacta
          placeholder="Guardar no baú…"
          valor=""
          opcoes={[
            ...t.mnemospheres.map((m) => ({ valor: m.id, rotulo: m.name || 'Mnemosfera' })),
            ...t.hoplospheres.map((h) => ({
              valor: h.id,
              rotulo: hoplosferaDoCatalogo(h.catalog)?.livro ?? h.catalog,
            })),
          ]}
          aoMudar={(v) =>
            void executar(
              () => guardarEsfera(campanhaId, ficha.id, v),
              'Não deu para guardar a tecnosfera.',
            )
          }
        />
      )}
      {mestre && (
        <Escolha
          rotulo="Pôr uma hoplosfera no baú"
          acao
          compacta
          placeholder="Pôr uma hoplosfera no baú…"
          valor=""
          opcoes={HOPLOSFERAS.map((h) => ({ valor: h.id, rotulo: `${h.d66} · ${h.livro}` }))}
          aoMudar={(v) =>
            void executar(
              () =>
                criarEsfera(campanhaId, {
                  kind: 'hoplosphere',
                  name: hoplosferaDoCatalogo(v)?.livro ?? v,
                  data: { catalog: v, notes: '' },
                }),
              'Não deu para pôr a hoplosfera no baú.',
            )
          }
        />
      )}
      {mestre && (
        <Botao
          desligado={ocupado}
          onClick={() =>
            void executar(
              () =>
                criarEsfera(campanhaId, {
                  kind: 'mnemosphere',
                  name: 'Mnemosfera',
                  data: { classCatalog: null, skills: [], heroic: null, notes: '' },
                }),
              'Não deu para pôr a mnemosfera no baú.',
            )
          }
        >
          + Mnemosfera vazia no baú
        </Botao>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- o card

/** O card das Tecnosferas (Atlas Techno Fantasy): só aparece com o modo ligado ou com dados. */
export function Tecnosferas() {
  const { dados, mudarDados, naCriacao } = useFu()
  const editavel = useEdicao()
  const modo = useModoDeTecnosferas()
  const t = dados.technospheres
  const algo = t.mnemospheres.length > 0 || t.hoplospheres.length > 0
  const mnemo = temMnemosferas(modo) || t.mnemospheres.length > 0
  const hoplo = temHoplosferas(modo) || t.hoplospheres.length > 0
  const equipados = itensEquipados(dados)
  const avisos = avisosDasTecnosferas(
    dados,
    dados.inventory.items.map((i) => ({
      id: i.id,
      nome: i.name || 'Item',
      arma: i.kind === 'weapon',
      armadura: i.kind === 'armor',
    })),
    equipados.map((i) => i.id),
    modo,
  )
  const perfil = perfilDoModo(modo)
  const foraDasRegras = restringeEquipamento(modo)
    ? dados.inventory.items.filter((i) => (i.kind === 'weapon' && !i.custom) || i.kind === 'shield')
    : []
  if (modo === 'off' && !algo)
    return (
      <p className="fx-pq m-0">
        As Tecnosferas estão desligadas nesta mesa. O mestre liga em Regras da mesa.
      </p>
    )
  return (
    <div className="flex flex-col gap-3">
      <p className="fx-pq m-0">
        <strong>{ROTULO_DO_MODO[modo]}.</strong> {DICA_DO_MODO[modo]}
      </p>
      {modo !== 'off' && t.profile !== perfil && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="fx-pq fu-aviso-pq">
            O perfil da ficha ({t.profile}) difere do modo da mesa ({perfil}).
          </span>
          {editavel && (
            <Botao onClick={() => mudarDados({ technospheres: { profile: perfil } })}>
              Aplicar o perfil da mesa
            </Botao>
          )}
        </div>
      )}
      {foraDasRegras.length > 0 && (
        <p className="fx-pq fu-aviso-pq m-0">
          Neste modo o equipamento é restrito a armas personalizadas, armaduras e acessórios. Fora
          das regras: {foraDasRegras.map((i) => i.name || 'item').join(', ')}. Dual Shieldbearer e o
          magicanhão ficam de fora.
        </p>
      )}
      {mnemo && <Mnemosferas />}
      {hoplo && <Hoplosferas />}
      {mnemosferasIntegradas(modo) && <Integradas />}
      {!naCriacao && <Bau />}
      {(mnemo || hoplo) && <Encaixes mnemo={mnemo} hoplo={hoplo} />}
      {avisos.length > 0 && (
        <ul className="fx-pq fu-aviso-pq m-0 pl-4">
          {avisos.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
