import { useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Escolha } from '@/components/comum/Escolha'
import { FecharModal, Modal } from '@/components/comum/Modal'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { chaveDosClocks } from '@/lib/api/clocks'
import { chaveDasFichas } from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { NOME_DO_VILAO, ULTIMA_DO_VILAO } from '../npc/ficha'
import { ESPECIES_DE_NPC, NOME_DA_ESPECIE } from '../npc/modelo'
import { CRIATURAS, GRUPOS_DE_CHEFES, NOME_DO_ATLAS, VILOES } from './catalogo'
import { criarAntagonistaAmbiental, criarCriatura, criarGrupo } from './criar'
import type { GrupoDeNpc, ModeloDeNpc } from './modelo'

type Aba = 'criaturas' | 'chefes' | 'viloes'

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'criaturas', rotulo: 'Criaturas' },
  { id: 'chefes', rotulo: 'Chefes' },
  { id: 'viloes', rotulo: 'Vilões' },
]

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const fichasDoGrupo = (g: GrupoDeNpc) => g.membros.reduce((n, m) => n + (m.quantidade ?? 1), 0)

interface Criado {
  texto: string
  link: string
}

const NIVEIS = [
  ...new Set([
    ...CRIATURAS.map((c) => c.nivel),
    ...GRUPOS_DE_CHEFES.map((g) => g.nivel),
    ...VILOES.map((g) => g.nivel),
  ]),
].sort((a, b) => a - b)

/**
 * O Bestiário pronto do mestre (passo 19): criaturas do livro básico, Exemplos de Chefes e vilões
 * dos Atlas. "Criar" faz uma cópia comum na campanha (ficha de NPC editável, sem ligação com o
 * modelo); o jogador só vê o que estudar (passo 18).
 */
export function Bestiario({
  campanha,
  aberto,
  onFechar,
}: {
  campanha: DetalheDaCampanha
  aberto: boolean
  onFechar: () => void
}) {
  const queryClient = useQueryClient()
  const [aba, setAba] = useState<Aba>('criaturas')
  const [busca, setBusca] = useState('')
  const [especie, setEspecie] = useState('')
  const [nivel, setNivel] = useState('')
  const [criando, setCriando] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [criado, setCriado] = useState<Criado | null>(null)

  const termo = norm(busca.trim())
  const nivelCerto = (n: number) => !nivel || n === Number(nivel)

  const criaturas = useMemo(
    () =>
      CRIATURAS.filter(
        (c) =>
          (!termo || norm(c.nome).includes(termo)) &&
          (!especie || c.especie === especie) &&
          (!nivel || c.nivel === Number(nivel)),
      ),
    [termo, especie, nivel],
  )
  const doGrupo = (g: GrupoDeNpc) =>
    (!termo ||
      norm(g.nome).includes(termo) ||
      g.membros.some((m) => norm(m.modelo.nome).includes(termo))) &&
    (!especie || g.membros.some((m) => m.modelo.especie === especie)) &&
    nivelCerto(g.nivel)
  const chefes = GRUPOS_DE_CHEFES.filter(doGrupo)
  const viloes = VILOES.filter(doGrupo)

  const rodar = async (id: string, fazer: () => Promise<Criado>) => {
    setErro(null)
    setCriado(null)
    setCriando(id)
    try {
      setCriado(await fazer())
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setCriando(null)
      void queryClient.invalidateQueries({ queryKey: chaveDasFichas(campanha.id) })
      void queryClient.invalidateQueries({ queryKey: chaveDosClocks(campanha.id) })
    }
  }

  const criarNpc = (m: ModeloDeNpc) =>
    rodar(m.id, async () => {
      const f = await criarCriatura(campanha.id, m)
      return { texto: `${f.name} criado.`, link: `/campanhas/${campanha.id}/fichas/${f.id}` }
    })
  const criarDoGrupo = (g: GrupoDeNpc) =>
    rodar(g.id, async () => {
      const r = await criarGrupo(campanha.id, g)
      const clocks = r.clocks ? ` e ${r.clocks} relógio${r.clocks > 1 ? 's' : ''}` : ''
      return {
        texto: [
          `${g.nome}: ${r.fichas.length} ficha${r.fichas.length > 1 ? 's' : ''}${clocks} criada${r.fichas.length > 1 ? 's' : ''}.`,
          ...r.notas,
        ].join(' '),
        link: `/campanhas/${campanha.id}/fichas/${r.principal.id}`,
      }
    })

  const vazio =
    (aba === 'criaturas' && criaturas.length === 0) ||
    (aba === 'chefes' && chefes.length === 0) ||
    (aba === 'viloes' && viloes.length === 0)

  return (
    <Modal aberto={aberto} onFechar={onFechar} rotuloId="bs-tit" className="ed-card cr-modal">
      <div className="ed-cab">
        <div className="nf-tit">
          <h2 id="bs-tit">Bestiário</h2>
        </div>
        <FecharModal onClick={onFechar} className="static" />
      </div>
      <div className="ed-corpo">
        <p className="fx-pq">
          Modelos prontos do livro e dos Atlas. Criar faz uma cópia comum na campanha: as criaturas
          nascem como Soldado e você ajusta a ficha como qualquer NPC. Só você vê este catálogo.
        </p>
        <div role="tablist" aria-label="Tipo de modelo" className="flex flex-wrap gap-2">
          {ABAS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={aba === a.id}
              className={aba === a.id ? 'fu-botao fu-botao-ativo' : 'fu-botao'}
              onClick={() => setAba(a.id)}
            >
              {a.rotulo}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="ed-campo grow">
            <span className="lb">Buscar</span>
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Nome da criatura ou do vilão"
              autoComplete="off"
            />
          </label>
          <div className="ed-campo">
            <span className="lb">Espécie</span>
            <Escolha
              rotulo="Espécie"
              vazia="Todas"
              valor={especie}
              aoMudar={setEspecie}
              formato="lista"
              opcoes={ESPECIES_DE_NPC.map((e) => ({ valor: e, rotulo: NOME_DA_ESPECIE[e] }))}
            />
          </div>
          <div className="ed-campo">
            <span className="lb">Nível</span>
            <Escolha
              rotulo="Nível"
              vazia="Todos"
              valor={nivel}
              aoMudar={setNivel}
              formato="lista"
              opcoes={NIVEIS.map((n) => ({ valor: String(n), rotulo: `Nível ${n}` }))}
            />
          </div>
        </div>

        {criado && (
          <p className="fx-pq" role="status">
            {criado.texto}{' '}
            <Link to={criado.link} onClick={onFechar}>
              Abrir ficha
            </Link>
          </p>
        )}
        {erro && (
          <p className="fx-pq text-vinho" role="alert">
            {erro}
          </p>
        )}

        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {aba === 'criaturas' &&
            criaturas.map((c) => (
              <Linha
                key={c.id}
                titulo={c.nome}
                sub={`Nv. ${c.nivel} · ${NOME_DA_ESPECIE[c.especie]} · PV ${c.pv} · PM ${c.pm}`}
                texto={c.desc}
                rotuloBotao="Criar NPC"
                ocupado={criando === c.id}
                desligado={criando !== null}
                aoCriar={() => void criarNpc(c)}
              />
            ))}
          {aba === 'chefes' &&
            chefes.map((g) => (
              <Linha
                key={g.id}
                titulo={g.nome}
                sub={`Nv. ${g.nivel} · ${fichasDoGrupo(g)} ficha(s) · Exemplo de Chefe do livro básico`}
                texto={g.desc}
                rotuloBotao="Criar chefe"
                ocupado={criando === g.id}
                desligado={criando !== null}
                aoCriar={() => void criarDoGrupo(g)}
              />
            ))}
          {aba === 'viloes' &&
            (!termo || norm('antagonista ambiental').includes(termo)) &&
            !especie &&
            !nivel &&
            (['minor', 'major', 'supreme'] as const).map((t) => (
              <Linha
                key={`ambiental-${t}`}
                titulo={`Antagonista ambiental (${NOME_DO_VILAO[t].toLowerCase()})`}
                sub={`${NOME_DO_VILAO[t]} (${ULTIMA_DO_VILAO[t]} Pontos de Ultima) · Atlas Natural Fantasy, p. 174`}
                texto="Miasma, maldição, doença ou desequilíbrio elemental que corrompe a região. Ficha em branco: monte a encarnação ou o cerne. As criaturas corrompidas podem gastar os Pontos de Ultima dele."
                rotuloBotao="Criar vilão"
                ocupado={criando === `ambiental-${t}`}
                desligado={criando !== null}
                aoCriar={() =>
                  void rodar(`ambiental-${t}`, async () => {
                    const f = await criarAntagonistaAmbiental(campanha.id, t)
                    return {
                      texto: `${f.name} criado.`,
                      link: `/campanhas/${campanha.id}/fichas/${f.id}`,
                    }
                  })
                }
              />
            ))}
          {aba === 'viloes' &&
            viloes.map((g) => (
              <Linha
                key={g.id}
                titulo={g.nome}
                sub={`Nv. ${g.nivel} · ${NOME_DO_VILAO[g.vilao]} (${ULTIMA_DO_VILAO[g.vilao]} Pontos de Ultima) · ${g.atlas ? NOME_DO_ATLAS[g.atlas] : ''} · ${fichasDoGrupo(g)} ficha(s)`}
                texto={g.desc}
                rotuloBotao="Criar vilão"
                ocupado={criando === g.id}
                desligado={criando !== null}
                aoCriar={() => void criarDoGrupo(g)}
              />
            ))}
        </ul>
        {vazio && <p className="fx-pq">Nada bate com esses filtros.</p>}
      </div>
    </Modal>
  )
}

function Linha({
  titulo,
  sub,
  texto,
  rotuloBotao,
  ocupado,
  desligado,
  aoCriar,
}: {
  titulo: string
  sub: string
  texto: string
  rotuloBotao: string
  ocupado: boolean
  desligado: boolean
  aoCriar: () => void
}) {
  return (
    <li className="cartao flex items-start justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-col gap-1">
        <b>{titulo}</b>
        <span className="fx-pq">{sub}</span>
        {texto && <span className="fx-pq">{texto}</span>}
      </div>
      <button type="button" className="fu-botao shrink-0" disabled={desligado} onClick={aoCriar}>
        {ocupado ? 'Criando…' : rotuloBotao}
      </button>
    </li>
  )
}
