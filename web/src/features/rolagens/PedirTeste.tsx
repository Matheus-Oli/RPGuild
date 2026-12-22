import { useQueryClient } from '@tanstack/react-query'
import { EyeOff } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { definicaoDoSistema } from '@/features/fichas/sistemas/registro'
import { CATEGORIAS_COM_CHECK, type CategoriaDoTeste } from '@/features/fichas/sistemas/tipos'
import {
  chaveDaCampanha,
  chaveDosMembros,
  useMembros,
  type DetalheDaCampanha,
} from '@/lib/api/campanhas'
import { isApiError } from '@/lib/api/problem'
import { pedirTeste } from '@/lib/api/rolagens'
import { TIPO_LIVRE, useDadosLivres } from './dadosLivres'
import { BANDEJA_LIVRE } from './regras'
import { SeletorDeDados } from './SeletorDeDados'

type Grupo = CategoriaDoTeste | 'livre'

const GRUPOS: { id: Grupo; nome: string }[] = [
  { id: 'skill', nome: 'Perícias' },
  { id: 'ability', nome: 'Atributos' },
  { id: 'saving_throw', nome: 'Salvaguardas' },
  { id: 'initiative', nome: 'Iniciativa' },
  { id: 'livre', nome: 'Dados livres' },
]

/** O texto do erro ao pedir: 409 (já tem um aberto), 400 (jogador recusado) ou o da API. */
function erroAoPedir(erro: unknown): string {
  if (!isApiError(erro)) return 'Não foi possível pedir o teste. Confira a conexão e tente de novo.'
  if (erro.status === 409) return 'Já existe um pedido aberto. Encerre-o para pedir outro.'
  if (erro.status === 400 && Array.isArray(erro.problem.rejected))
    return 'Algum jogador escolhido não está mais na mesa. Confira a lista e tente de novo.'
  return erro.problem.detail ?? 'Não foi possível pedir o teste.'
}

/**
 * "Pedir teste" (só o mestre): o teste (perícia, atributo, salvaguarda ou iniciativa, com a
 * `key` e o `label` do sistema) ou dados livres (a fórmula), quem rola (todos os jogadores, para começar) e, se quiser, a CD
 * que só ele vê. No teste cego, nem ele vê os resultados até cada um revelar (ex.: esconderijo). Um
 * pedido aberto por vez: com um aberto, mostra o aviso no lugar do formulário.
 */
export function PedirTeste({ campanha }: { campanha: DetalheDaCampanha }) {
  const queryClient = useQueryClient()
  const def = definicaoDoSistema(campanha.system.slug)
  const membros = useMembros(campanha.id)
  const jogadores = (membros.data ?? []).filter((m) => m.role === 'player')
  const aberto = (campanha.tray ?? BANDEJA_LIVRE).rollRequest
  // Os testes do sistema sem ficha nenhuma: só a chave e o nome importam aqui.
  const testes = useMemo(
    () =>
      def
        ? def.testes(def.dadosIniciais()).filter((t) => CATEGORIAS_COM_CHECK.includes(t.categoria))
        : [],
    [def],
  )
  const [grupo, setGrupo] = useState<Grupo>('skill')
  const [testeId, setTesteId] = useState<string | null>(null)
  /** Começam todos marcados: guarda só quem o mestre desmarcou. */
  const [fora, setFora] = useState<Set<string>>(() => new Set())
  const [cd, setCd] = useState('')
  const [cego, setCego] = useState(false)
  const livres = useDadosLivres()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const doGrupo = testes.filter((t) => t.categoria === grupo)
  const doSistema = testes.find((t) => `${t.categoria}:${t.key}` === testeId)
  /** O `check` do pedido: o teste do sistema ou a fórmula dos dados livres. */
  const check =
    grupo === 'livre'
      ? livres.valida
        ? { type: TIPO_LIVRE, key: livres.formula, label: livres.formula }
        : null
      : doSistema
        ? { type: doSistema.categoria, key: doSistema.key, label: doSistema.label }
        : null
  const chamados = jogadores.filter((j) => !fora.has(j.userId))
  const valorDaCd = cd ? Number.parseInt(cd, 10) : null
  const cdValida = valorDaCd === null || (valorDaCd >= 1 && valorDaCd <= 99)
  const pronto = !!check && chamados.length > 0 && cdValida

  if (aberto?.status === 'open')
    return (
      <div className="bj-aviso" role="status">
        <span>
          Já há um pedido aberto: <b>{aberto.check.label}</b>. Encerre-o no card acima para pedir
          outro.
        </span>
      </div>
    )

  if (!def)
    return <p className="bj-vazio">Este sistema ainda não tem testes para pedir no RPGuild.</p>

  const pedir = async () => {
    if (!pronto || enviando || !check) return
    setEnviando(true)
    setErro(null)
    try {
      const pedido = await pedirTeste(campanha.id, {
        check,
        userIds: chamados.map((j) => j.userId),
        ...(valorDaCd !== null ? { dc: valorDaCd } : {}),
        ...(cego ? { blind: true } : {}),
      })
      queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(campanha.id), (c) =>
        c?.tray ? { ...c, tray: { ...c.tray, rollRequest: pedido } } : c,
      )
      setTesteId(null)
      livres.limpar()
      setCd('')
      setCego(false)
    } catch (e) {
      setErro(erroAoPedir(e))
      if (isApiError(e) && e.status === 409)
        void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanha.id), exact: true })
      if (isApiError(e) && e.status === 400)
        void queryClient.invalidateQueries({ queryKey: chaveDosMembros(campanha.id) })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="bj-bloco" role="tabpanel" aria-label="Pedir teste">
      <span className="lb">Teste</span>
      <div className="bj-chips" role="group" aria-label="Tipo de teste">
        {GRUPOS.map((g) => (
          <button
            key={g.id}
            type="button"
            className="bj-chip"
            aria-pressed={grupo === g.id}
            onClick={() => {
              setGrupo(g.id)
              setTesteId(null)
            }}
          >
            {g.nome}
          </button>
        ))}
      </div>
      {grupo === 'livre' ? (
        <SeletorDeDados livres={livres} />
      ) : (
        <div className="bj-testes" role="group" aria-label="Teste pedido">
          {doGrupo.map((t) => {
            const id = `${t.categoria}:${t.key}`
            return (
              <button
                key={id}
                type="button"
                className="bj-teste"
                aria-pressed={testeId === id}
                onClick={() => setTesteId(id)}
              >
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>
      )}

      <span className="lb">Quem rola</span>
      {membros.isPending ? (
        <p className="bj-vazio">Carregando os jogadores…</p>
      ) : jogadores.length ? (
        <div className="bj-chips" role="group" aria-label="Quem rola">
          {jogadores.map((j) => (
            <button
              key={j.userId}
              type="button"
              className="bj-chip"
              aria-pressed={!fora.has(j.userId)}
              onClick={() =>
                setFora((f) => {
                  const novo = new Set(f)
                  if (novo.has(j.userId)) novo.delete(j.userId)
                  else novo.add(j.userId)
                  return novo
                })
              }
            >
              {j.name}
            </button>
          ))}
        </div>
      ) : (
        <p className="bj-vazio">Ainda não há jogadores na mesa.</p>
      )}

      <div className="bj-linha">
        <label className="lb" htmlFor="bj-cd">
          CD · só você vê
        </label>
        <input
          id="bj-cd"
          className="bj-mod num"
          inputMode="numeric"
          placeholder="—"
          maxLength={2}
          aria-invalid={!cdValida}
          aria-describedby="bj-cd-dica"
          value={cd}
          onChange={(e) => setCd(e.target.value.replace(/\D/g, ''))}
        />
        <span id="bj-cd-dica" className="bj-pq">
          Opcional, de 1 a 99.
        </span>
      </div>

      <button
        type="button"
        className="bj-oc"
        aria-pressed={cego}
        onClick={() => setCego((c) => !c)}
      >
        <EyeOff aria-hidden="true" size={18} strokeWidth={1.8} />
        <span>
          <b>Teste cego (nem você vê)</b>
          <small>Só quem rolou vê o resultado, até revelar. Bom para esconderijo e afins.</small>
        </span>
        <span className="bj-sw" aria-hidden="true" />
      </button>

      {erro && (
        <p className="bj-erro" role="alert">
          {erro}
        </p>
      )}
      <Button
        type="button"
        className="bj-rolar"
        disabled={!pronto || enviando}
        onClick={() => void pedir()}
      >
        {check
          ? `PEDIR ${check.label.toUpperCase()}`
          : grupo === 'livre'
            ? 'ESCOLHA OS DADOS'
            : 'ESCOLHA O TESTE'}
      </Button>
    </div>
  )
}
