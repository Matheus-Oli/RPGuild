import { Dices } from 'lucide-react'
import { useState } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { textoDaRef, type Ref, type RegistroDoConteudo } from '@/lib/api/conteudo'
import { mensagemDoErro } from '@/lib/api/formulario'
import { rolarSemFicha } from '@/lib/api/rolagens'
import { Pilulas } from '../../../componentes/campos'
import { Bloco, Cartoes, Detalhe, EscolhaNaTela } from '../criacao/componentes'
import type { EscolhaAtiva, PassoDaEscolha } from '../criacao/escolhas'
import { ATRIBUTOS, LADOS, PV_FIXO, type Atributo } from '../dados'
import { comSinal, type Numeros } from '../motor'
import { NOME_DO_ATRIBUTO } from '../textos'
import { caracteristicasAte, maiorNivelDeMagia, talentosEscolhidos } from './escolhas'
import { chaveDoAumento } from './estado'
import { aumentosDoTalento, magiasDaSubclasse, pvDoNivel } from './montar'
import type { PropsDoPassoDoNivel } from './passos'

/** As telas dos passos do "Subir de nível" (visual papiro do assistente de criação). */

const SELO_DA_ORIGEM: Partial<Record<Ref['origin'], string>> = {
  legacy: 'Legacy',
  homebrew: 'Do mestre',
}

const milhar = (n: number) => n.toLocaleString('pt-BR')

/** Os pré-requisitos de multiclasse da classe que os atributos não cumprem ("INT 13 (Mago)"). */
function preRequisitoDeMulticlasse(classe: RegistroDoConteudo<'class'>, n: Numeros) {
  const pre = classe.data.multiclass?.prerequisites
  if (!pre) return null
  const atributos = ATRIBUTOS.filter((a) => pre.abilities[a] !== undefined)
  if (!atributos.length) return null
  const cumpre = (a: Atributo) => n.atributos[a].valor.valor >= (pre.abilities[a] ?? 0)
  if (pre.any ? atributos.some(cumpre) : atributos.every(cumpre)) return null
  return `${atributos
    .filter((a) => pre.any || !cumpre(a))
    .map((a) => `${NOME_DO_ATRIBUTO[a].sigla} ${pre.abilities[a]}`)
    .join(pre.any ? ' ou ' : ', ')} (${classe.name})`
}

/** As escolhas de um passo do nível (com o que a ficha já tem fora das opções). */
function Escolhas({
  p,
  passo,
  so,
}: {
  p: PropsDoPassoDoNivel
  passo: PassoDaEscolha
  so?: (a: EscolhaAtiva) => boolean
}) {
  return p.ativas
    .filter((a) => a.passo === passo && (!so || so(a)))
    .map((a) => (
      <EscolhaNaTela
        key={a.chave}
        ativa={a}
        estado={p.estado}
        regs={p.regs}
        numeros={p.antes.doCatalogo ? p.antes : undefined}
        aoMudar={p.mudarEscolha}
        excluir={p.excluir(a)}
        extras={p.extras(a)}
      />
    ))
}

/** Passo 1: continuar numa classe ou começar outra (multiclasse), com o XP só de sugestão. */
export function PassoClasseDoNivel(p: PropsDoPassoDoNivel) {
  const { d, estado, mudar, classes, antes, xpDoNivel, regs } = p
  const total = d.identity.classes.reduce((t, c) => t + c.level, 0)
  const xp = d.identity.xp ?? 0
  const chave = estado.classe ? textoDaRef(estado.classe) : null
  const atuais = d.identity.classes.filter((c) => c.ref)
  const outras = (classes ?? []).filter(
    (c) => !atuais.some((x) => x.ref?.slug === c.slug && x.ref.origin === c.origin),
  )
  const escolher = (id: string) => {
    const c = [...atuais.map((x) => x.ref!), ...outras].find(
      (x) => textoDaRef({ type: 'class', slug: x.slug, origin: x.origin }) === id,
    )
    if (!c) return
    mudar({
      classe: { type: 'class', slug: c.slug, origin: c.origin },
      rolado: null,
      subclasse: null,
      escolhas: {},
      aumentos: {},
    })
  }
  const nova = regs.classe && regs.novaClasse ? regs.classe : null
  const avisos = nova
    ? [nova, ...atuais.flatMap((x) => classes?.find((c) => c.slug === x.ref?.slug) ?? [])].flatMap(
        (c) => preRequisitoDeMulticlasse(c, antes) ?? [],
      )
    : []

  return (
    <>
      <Bloco titulo="Experiência">
        <p>
          XP atual: <b>{milhar(xp)}</b>
          {xpDoNivel !== undefined && (
            <>
              {' '}
              · o nível {total + 1} pede <b>{milhar(xpDoNivel)}</b>
            </>
          )}
        </p>
        {xpDoNivel !== undefined && xp < xpDoNivel && (
          <p className="fx-pq">
            O XP ainda não alcança o próximo nível. É só uma sugestão: dá para subir mesmo assim.
          </p>
        )}
      </Bloco>
      <Bloco titulo="Continuar numa classe">
        <Cartoes
          rotulo="Classe atual"
          valor={chave}
          aoEscolher={escolher}
          itens={atuais.map((c) => ({
            id: textoDaRef(c.ref!),
            titulo: c.name,
            subtitulo: `nível ${c.level} → ${c.level + 1}`,
          }))}
        />
      </Bloco>
      <Bloco titulo="Ou começar outra classe (multiclasse)">
        {!classes ? (
          <p className="fx-pq">Carregando as classes…</p>
        ) : (
          <Cartoes
            rotulo="Classe nova"
            valor={chave}
            aoEscolher={escolher}
            itens={outras.map((c) => ({
              id: textoDaRef({ type: 'class', slug: c.slug, origin: c.origin }),
              titulo: c.name,
              subtitulo: `nível 1 · ${c.data.hitDie}`,
              selo: SELO_DA_ORIGEM[c.origin],
            }))}
          />
        )}
        {nova && (
          <>
            {avisos.length > 0 && (
              <p className="cr-nota text-vinho">pré-requisito não cumprido: {avisos.join(', ')}</p>
            )}
            <p className="fx-pq">
              Na classe nova você recebe só as proficiências de multiclasse dela, sem o PV máximo do
              dado no nível 1 e sem o equipamento inicial.
            </p>
          </>
        )}
      </Bloco>
    </>
  )
}

/** O dado de vida rolado pelo servidor (uma vez só). */
function RolagemDoPv({ p }: { p: PropsDoPassoDoNivel }) {
  const { estado, mudar, regs, campanhaId } = p
  const [rolando, setRolando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const classe = regs.classe!
  const dado = classe.data.hitDie

  const rolar = async () => {
    setRolando(true)
    setErro(null)
    try {
      const r = await rolarSemFicha(
        campanhaId,
        `1${dado}`,
        `PV do nível ${regs.nivel} de ${classe.name}`,
      )
      const valor = r.results.find((t) => t.dice?.length)?.subtotal ?? r.total
      if (typeof valor !== 'number') throw new Error('A rolagem não voltou com o valor.')
      mudar({ rolado: valor })
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setRolando(false)
    }
  }

  if (estado.rolado !== null)
    return (
      <p>
        Rolou <b>{estado.rolado}</b> no {dado}.
      </p>
    )
  return (
    <>
      <button
        type="button"
        className="bj-link cr-rolar"
        disabled={rolando}
        onClick={() => void rolar()}
      >
        <Dices aria-hidden="true" size={16} strokeWidth={1.8} />{' '}
        {rolando ? 'Rolando…' : `Rolar 1${dado}`}
      </button>
      <p className="fx-pq">O servidor rola uma vez só.</p>
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
    </>
  )
}

/** Passo 2: o PV do nível, fixo (padrão) ou rolado, já somando a CON (mínimo 1). */
export function PassoPvDoNivel(p: PropsDoPassoDoNivel) {
  const { estado, mudar, regs, antes, depois, opcoes } = p
  const classe = regs.classe!
  const dado = classe.data.hitDie
  const con = (depois ?? antes).atributos.con.mod
  const valor = pvDoNivel(estado, classe)
  const pronto = estado.pv === 'fixo' || estado.rolado !== null
  return (
    <Bloco titulo={`PV do nível ${regs.nivel} de ${classe.name}`}>
      <Pilulas
        rotulo="Como ganhar os PV"
        valor={estado.pv}
        aoMudar={(pv) => mudar({ pv })}
        opcoes={[
          { id: 'fixo', rotulo: `Fixo (${PV_FIXO[dado]})` },
          ...(opcoes.allowRolledHp ? [{ id: 'rolado' as const, rotulo: `Rolar 1${dado}` }] : []),
        ]}
      />
      <p className="fx-pq">
        {estado.pv === 'fixo'
          ? `O valor fixo do ${dado} é ${PV_FIXO[dado]} (a média do dado, arredondada para cima).`
          : `Rola 1${dado} (de 1 a ${LADOS[dado]}).`}
      </p>
      {estado.pv === 'rolado' && <RolagemDoPv p={p} />}
      {pronto && (
        <p>
          {valor} {estado.pv === 'fixo' ? '(fixo)' : '(dado)'} {comSinal(con)} CON ={' '}
          <b>{Math.max(1, valor + con)} PV</b>
          {valor + con < 1 && ' (mínimo 1)'}
        </p>
      )}
      <p className="fx-pq">
        A ficha guarda o valor do dado; a CON soma em todos os níveis (se ela subir, o PV máximo
        acompanha).
      </p>
    </Bloco>
  )
}

/** Passo 3: as características que chegam no nível, a subclasse e as escolhas delas. */
export function PassoCaracteristicasDoNivel(p: PropsDoPassoDoNivel) {
  const { regs, estado, mudar, subclasses, pedeSubclasse } = p
  const novas = caracteristicasAte(regs, regs.nivel).filter((x) => x.nivel === regs.nivel)
  return (
    <>
      <Bloco titulo={`Nível ${regs.nivel} de ${regs.classe?.name ?? 'classe'}`}>
        {novas.length === 0 ? (
          <p className="fx-pq">Nenhuma característica nova neste nível.</p>
        ) : (
          novas.map(({ caracteristica: f, daSubclasse }) => (
            <Detalhe
              key={f.slug}
              titulo={f.name}
              resumo={[daSubclasse ? regs.subclasse?.name : null, f.data.summary]
                .filter(Boolean)
                .join(' · ')}
              texto={f.data.description}
            />
          ))
        )}
      </Bloco>
      {pedeSubclasse && (
        <Bloco titulo="Subclasse">
          {!subclasses.length ? (
            <p className="fx-pq">Carregando as subclasses…</p>
          ) : (
            <>
              <Cartoes
                rotulo="Subclasse"
                valor={estado.subclasse}
                aoEscolher={(slug) => mudar({ subclasse: slug })}
                itens={subclasses.map((s) => ({
                  id: s.slug,
                  titulo: s.name,
                  subtitulo: s.data.summary,
                  selo: SELO_DA_ORIGEM[s.origin],
                }))}
              />
              {regs.subclasse?.data.description && (
                <Detalhe
                  titulo={`Sobre: ${regs.subclasse.name}`}
                  texto={regs.subclasse.data.description}
                />
              )}
            </>
          )}
        </Bloco>
      )}
      {p.ativas.some((a) => a.passo === 'caracteristicas') && (
        <Bloco titulo="Escolhas do nível">
          <Escolhas p={p} passo="caracteristicas" />
        </Bloco>
      )}
    </>
  )
}

/** Os "+1" de atributo de um talento: +2 num atributo ou +1 em dois (teto do talento). */
function AumentosDoTalento({
  p,
  talento,
  chave,
}: {
  p: PropsDoPassoDoNivel
  talento: RegistroDoConteudo<'feat'>
  chave: string
}) {
  const info = aumentosDoTalento(talento)!
  const valores = p.estado.aumentos[chave] ?? []
  const [doisEmUm, setDoisEmUm] = useState(
    info.doisEmUm && valores.length === 2 && valores[0] === valores[1],
  )
  const mudar = (v: Atributo[]) => p.mudar({ aumentos: { ...p.estado.aumentos, [chave]: v } })
  const atual = (a: Atributo) => p.antes.atributos[a].valor.valor
  const cabe = (a: Atributo, mais: number) => atual(a) + mais <= info.maximo
  return (
    <div className="cr-escolha">
      <div className="cr-escolha-cab">
        <span className="lb">Aumentos de atributo</span>
        <span className="fx-pq">
          {talento.name} · máx. {info.maximo}
        </span>
      </div>
      {info.doisEmUm && (
        <Pilulas
          rotulo="Como aumentar"
          valor={doisEmUm ? 'dois' : 'uns'}
          aoMudar={(m) => {
            setDoisEmUm(m === 'dois')
            mudar([])
          }}
          opcoes={[
            { id: 'dois', rotulo: '+2 em um' },
            { id: 'uns', rotulo: '+1 em dois' },
          ]}
        />
      )}
      <div className="bj-chips" role="group" aria-label={`Atributos de ${talento.name}`}>
        {info.de.map((a) => {
          const marcado = valores.includes(a)
          const mais = doisEmUm ? 2 : 1
          const cheio = !doisEmUm && valores.length >= info.total
          return (
            <button
              key={a}
              type="button"
              className="bj-chip"
              aria-pressed={marcado}
              disabled={!marcado && (!cabe(a, mais) || cheio)}
              title={`${NOME_DO_ATRIBUTO[a].nome} ${atual(a)} → ${Math.min(info.maximo, atual(a) + mais)}`}
              onClick={() =>
                mudar(
                  doisEmUm
                    ? marcado
                      ? []
                      : [a, a]
                    : marcado
                      ? valores.filter((x) => x !== a)
                      : [...valores, a],
                )
              }
            >
              {NOME_DO_ATRIBUTO[a].sigla} {atual(a)}
              {marcado ? ` → ${atual(a) + (doisEmUm ? 2 : 1)}` : ''}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Passo 4: Aumento no Valor de Atributo, outro talento, Dádiva Épica e o que eles pedem. */
export function PassoTalentosDoNivel(p: PropsDoPassoDoNivel) {
  const escolhidos = talentosEscolhidos(p.ativas, p.estado)
  return (
    <Bloco titulo="Talentos">
      <p className="fx-pq">
        O Aumento no Valor de Atributo dá +2 num atributo ou +1 em dois (até 20). Outro talento
        também vale; o pré-requisito que faltar só aparece como aviso.
      </p>
      <Escolhas p={p} passo="talentos" so={(a) => !a.doTalento} />
      {escolhidos.map(({ ativa, slug }) => {
        const t = p.regs.talentos.get(slug)
        if (!t) return null
        const chave = chaveDoAumento(ativa.chave, slug)
        return (
          <div key={chave}>
            {aumentosDoTalento(t) && <AumentosDoTalento p={p} talento={t} chave={chave} />}
            <Escolhas p={p} passo="talentos" so={(a) => a.prefixo === `feat:${slug}`} />
          </div>
        )
      })}
    </Bloco>
  )
}

/** Passo 5 (quem conjura): truques, preparadas e grimório pela tabela da classe. */
export function PassoMagiasDoNivel(p: PropsDoPassoDoNivel) {
  const { regs } = p
  const classe = regs.classe
  const conj = classe?.data.spellcasting
  const maior = maiorNivelDeMagia(classe, regs.nivel)
  const daSubclasse = magiasDaSubclasse(regs, !!p.estado.subclasse).flatMap(
    ({ slug }) => regs.obter('spell', slug, classe?.origin)?.name ?? [],
  )
  return (
    <Bloco titulo={`Magias de ${classe?.name ?? 'classe'}`}>
      {conj && (
        <p className="fx-pq">
          Atributo de conjuração: {NOME_DO_ATRIBUTO[conj.ability].nome}. Magias até o nível{' '}
          {Math.max(1, maior)}.
          {conj.preparation === 'spellbook' &&
            ' As novas do grimório podem ser de qualquer nível para o qual você tem espaço; as preparadas saem do grimório.'}
        </p>
      )}
      <Escolhas p={p} passo="magias" />
      {daSubclasse.length > 0 && (
        <p>
          <b>Sempre preparadas ({regs.subclasse?.name}):</b> {daSubclasse.join(', ')}
        </p>
      )}
      <p className="fx-pq">
        Trocar um truque ou uma magia preparada, quando a classe permite, fica por sua conta no card
        de Magias (veja a descrição da característica).
      </p>
    </Bloco>
  )
}
