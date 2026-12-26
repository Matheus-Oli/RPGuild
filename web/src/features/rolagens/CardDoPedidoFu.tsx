import { useQueryClient } from '@tanstack/react-query'
import { BellRing } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { Button } from '@/components/ui/button'
import { lerDados } from '@/features/fichas/sistemas/fu/dados'
import { forcaDoBond, initiative } from '@/features/fichas/sistemas/fu/regras'
import { depoisDeRolar, testes } from '@/features/fichas/sistemas/fu/testes'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { remendarFicha, useFicha, useFichas } from '@/lib/api/fichas'
import { isApiError } from '@/lib/api/problem'
import { chaveDoFeedDaBandeja, encerrarPedido, type PedidoDeTeste } from '@/lib/api/rolagens'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { comSituacional, SITUACIONAIS } from './checkFu'
import {
  DL_DO_APOIO,
  dlDaResposta,
  dlDoPedido,
  FAIXAS_DO_OPEN,
  NOME_DO_TIPO_FU,
  papelNoPedidoFu,
  resultadoDoPedidoFu,
  textoDaResposta,
  tipoDoPedidoFu,
} from './pedidoFu'
import { useEnviarPelaBandeja } from './useEnviarPelaBandeja'

interface CardDoPedidoFuProps {
  campanha: DetalheDaCampanha
  pedido: PedidoDeTeste
  meuId: string | undefined
  /** A ficha aberta na tela, se for da pessoa: é com ela que o chamado responde. */
  fichaId?: string
}

/**
 * O pedido de Check do Fabula Ultima no topo da bandeja, para todos: o tipo, o Check, a DL (todos
 * veem) e cada chamado com "aguardando" ou o resultado. No Opposed, quem venceu (empate: repitam);
 * no Group Check e na Iniciativa, a conta do líder (+1 por apoio que passou e a maior força de Bond
 * com ele) e, na Iniciativa, o lado que começa. O apoio escolhe o Bond dele com o líder; o líder só
 * rola depois de todos os apoios.
 */
export function CardDoPedidoFu({ campanha, pedido, meuId, fichaId }: CardDoPedidoFuProps) {
  const queryClient = useQueryClient()
  const mestre = campanha.role === 'gm'
  const eu = pedido.targets.find((t) => t.userId === meuId)
  const pendente = !!eu && !eu.roll
  const tipo = tipoDoPedidoFu(pedido.check)
  const papel = meuId ? papelNoPedidoFu(pedido, meuId) : null
  const apoiosFaltando = pedido.targets.some(
    (t) => t.userId !== pedido.check.group?.leaderId && !t.roll,
  )
  const liderEspera = papel === 'lider' && apoiosFaltando

  // A ficha com que o chamado responde: a aberta na tela, se for dele; senão, a primeira dele.
  const fichas = useFichas(campanha.id)
  const minhas = (fichas.data ?? []).filter((f) => f.owner.userId === meuId)
  // O mestre no Opposed escolhe o NPC com que rola.
  const [npcId, setNpcId] = useState<string | null>(null)
  const minha =
    minhas.find((f) => f.id === npcId) ?? minhas.find((f) => f.id === fichaId) ?? minhas[0] ?? null
  const ficha = useFicha(pendente && minha ? minha.id : '')
  const dados = useMemo(() => (ficha.data ? lerDados(ficha.data.data) : undefined), [ficha.data])
  const teste = dados ? (testes(dados).find((t) => t.key === pedido.check.key) ?? null) : null
  const [situacional, setSituacional] = useState(0)
  /** O Bond do apoio com o líder (o id do Bond); null = nenhum. */
  const [bondId, setBondId] = useState<string | null>(null)
  const bonds = (dados?.bonds ?? [])
    .map((b) => ({ id: b.id, nome: b.name || 'Sem nome', forca: forcaDoBond(b) }))
    .filter((b) => b.forca > 0)
  const bond = bonds.find((b) => b.id === bondId) ?? null
  const { enviar, rolando, erro, segundos, aguardando } = useEnviarPelaBandeja(campanha.id)
  const [encerrando, setEncerrando] = useState(false)

  // A Iniciativa soma o modificador de Initiative de cada um (p. 61).
  const modificador = (tipo === 'iniciativa' && dados ? initiative(dados) : 0) + situacional
  const formula = teste ? comSituacional(teste.formula, modificador) : ''

  const responder = () => {
    if (!teste || !minha || !meuId || !dados) return
    const dl = dlDaResposta(pedido, meuId)
    const fichaQueRolou = minha.id
    const npc = minha.isNpc
    const contexto = papel === 'apoio' ? ' (apoio)' : papel === 'lider' ? ' (líder)' : ''
    void enviar(
      {
        characterId: minha.id,
        description: `${tipo === 'iniciativa' ? 'Iniciativa' : teste.label}${contexto}`,
        formula,
        mode: 'normal',
        visibility: 'public',
        check: {
          type: 'fu_check',
          key: teste.key,
          attributes: teste.atributos,
          ...(dl != null ? { dl } : {}),
          ...(papel === 'apoio' && bond ? { leaderBond: bond.forca } : {}),
        },
        rollRequestId: pedido.id,
      },
      (r) => {
        // Todo Fumble de personagem de jogador dá 1 Fabula Point (p. 40), também no Support Check.
        const remendo = depoisDeRolar(dados, r, { npc })
        if (remendo) void remendarFicha(fichaQueRolou, { data: remendo as Record<string, unknown> })
      },
    ).then((ok) => ok && setSituacional(0))
  }

  const encerrar = async () => {
    setEncerrando(true)
    try {
      await encerrarPedido(campanha.id, pedido.id)
      queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(campanha.id), (c) =>
        c?.tray?.rollRequest?.id === pedido.id
          ? { ...c, tray: { ...c.tray, rollRequest: null } }
          : c,
      )
      void queryClient.invalidateQueries({ queryKey: chaveDoFeedDaBandeja(campanha.id) })
    } catch (e) {
      avisar(
        isApiError(e) && (e.status === 404 || e.status === 409)
          ? 'Este pedido já foi encerrado.'
          : 'Não foi possível encerrar o pedido. Tente de novo.',
        'erro',
      )
      void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanha.id), exact: true })
    } finally {
      setEncerrando(false)
    }
  }

  const resultado = resultadoDoPedidoFu(pedido)
  const dl = dlDoPedido(pedido)
  const escondida = !!pedido.check.hiddenDl
  const titulo = pedido.check.label
  const chamada = pedido.blind
    ? `O mestre pediu um ${NOME_DO_TIPO_FU[tipo]} cego`
    : tipo === 'iniciativa'
      ? 'Iniciativa do conflito'
      : `O mestre pediu um ${NOME_DO_TIPO_FU[tipo]}`
  return (
    <section className="bj-ped" aria-label={`Pedido do mestre: ${titulo}`}>
      <div className="bj-ped-cab">
        <span className="bj-ped-ico" aria-hidden="true">
          <BellRing size={18} strokeWidth={1.8} />
        </span>
        <div>
          <small>{chamada}</small>
          <b>{titulo}</b>
        </div>
        {dl != null && (
          <span
            className="bj-ped-cd num"
            title={
              tipo === 'iniciativa'
                ? 'A maior Iniciativa entre os adversários: o ND do líder'
                : pedido.check.group
                  ? `O ND do líder; os apoios rolam contra ${DL_DO_APOIO}`
                  : 'O nível de dificuldade'
            }
          >
            ND {dl}
            {escondida && ' · só você vê'}
          </span>
        )}
        {escondida && dl == null && (
          <span className="bj-ped-cd" title="O mestre escondeu o nível de dificuldade">
            ND escondido
          </span>
        )}
        {tipo === 'aberto' && (
          <span className="bj-ped-cd num" title="Teste aberto: o resultado diz o quão bem foi">
            {FAIXAS_DO_OPEN.map((f) => f.rotulo)
              .reverse()
              .join(' · ')}
          </span>
        )}
      </div>
      <ul className="bj-ped-l" aria-live="polite" aria-label="Quem foi chamado">
        {pedido.targets.map((t) => {
          const feito = !!t.roll
          const c = t.roll?.check
          const texto = t.roll ? textoDaResposta(pedido, t.userId, t.roll, t.success) : null
          const seuPapel = papelNoPedidoFu(pedido, t.userId)
          const ok = seuPapel !== 'lider' ? (c?.passed ?? t.success) : undefined
          const passou = ok == null ? null : ok ? 'passou' : 'falhou'
          const lado =
            seuPapel === 'lider'
              ? 'líder'
              : seuPapel === 'apoio'
                ? `apoio · ND ${DL_DO_APOIO}`
                : null
          return (
            <li key={t.userId} className={cn(feito ? 'feito' : 'espera', passou)}>
              <LinkDaPessoa foto nick={t.nick}>
                <Avatar nome={t.name} url={t.avatarUrl} className="bj-ped-av" />
              </LinkDaPessoa>
              <span className="bj-ped-n">
                <LinkDaPessoa nick={t.nick}>
                  {t.roll?.characterName && t.userId === pedido.check.opposed?.userId
                    ? t.roll.characterName
                    : t.name}
                </LinkDaPessoa>
                {t.userId === meuId && ' (você)'}
                {lado && <small className="bj-ped-lado"> · {lado}</small>}
              </span>
              <span className="bj-ped-r num">
                {feito ? (texto ?? (pedido.blind ? 'escondido' : '?')) : 'aguardando'}
                {c?.critical && seuPapel !== 'apoio' && (
                  <small className="bj-ped-lado"> · oportunidade</small>
                )}
              </span>
            </li>
          )
        })}
      </ul>

      {resultado && (
        <p className="bj-ped-venc" role="status">
          {resultado}
        </p>
      )}
      {pendente && mestre && papel === 'b' && minhas.length > 1 && (
        <div className="bj-chips" role="group" aria-label="NPC que rola">
          {minhas.map((f) => (
            <button
              key={f.id}
              type="button"
              className="bj-chip"
              aria-pressed={f.id === minha?.id}
              onClick={() => setNpcId(f.id)}
            >
              {f.name}
            </button>
          ))}
        </div>
      )}
      {pendente && papel === 'apoio' && dados && (
        <>
          <span className="lb">Seu Laço com o líder</span>
          <div className="bj-chips" role="group" aria-label="Seu Laço com o líder">
            <button
              type="button"
              className="bj-chip"
              aria-pressed={!bond}
              onClick={() => setBondId(null)}
            >
              Nenhum
            </button>
            {bonds.map((b) => (
              <button
                key={b.id}
                type="button"
                className="bj-chip"
                aria-pressed={bond?.id === b.id}
                onClick={() => setBondId(b.id)}
              >
                {b.nome} ({b.forca})
              </button>
            ))}
          </div>
          <p className="bj-vazio">
            Se você passar, o líder ganha +1 e, se for o maior entre os apoios que passaram, a força
            do Laço.
          </p>
        </>
      )}
      {pendente && teste && (
        <div className="bj-modo" role="group" aria-label="Modificador situacional">
          {SITUACIONAIS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={m.id < 0 ? 'm-d' : m.id > 0 ? 'm-v' : 'm-n'}
              title={m.titulo}
              aria-label={m.titulo}
              aria-pressed={situacional === m.id}
              onClick={() => setSituacional(m.id)}
            >
              {m.rotulo}
            </button>
          ))}
        </div>
      )}
      {pendente && pedido.blind && (
        <p className="bj-vazio">
          Teste cego: só você vê o resultado. Você pode revelar depois, no histórico.
        </p>
      )}
      {pendente &&
        (!minha ? (
          <p className="bj-vazio">
            {mestre
              ? 'Crie uma ficha de NPC para rolar o seu lado do teste.'
              : 'Você precisa de uma ficha nesta campanha para responder.'}
          </p>
        ) : (
          <Button
            type="button"
            className="bj-rolar"
            disabled={!teste || rolando || aguardando || liderEspera}
            onClick={responder}
          >
            {aguardando
              ? `AGUARDE ${segundos}s`
              : liderEspera
                ? 'AGUARDANDO OS APOIOS'
                : teste
                  ? `ROLAR ${tipo === 'iniciativa' ? 'INICIATIVA' : teste.label} (${formula})`
                  : 'CARREGANDO A FICHA…'}
          </Button>
        ))}
      {erro && (
        <p className="bj-erro" role="alert">
          {erro}
        </p>
      )}
      {mestre && (
        <button
          type="button"
          className="bj-link bj-ped-fim"
          disabled={encerrando}
          onClick={() => void encerrar()}
        >
          Encerrar pedido
        </button>
      )}
    </section>
  )
}
