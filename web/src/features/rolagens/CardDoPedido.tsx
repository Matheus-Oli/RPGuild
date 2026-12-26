import { useQueryClient } from '@tanstack/react-query'
import { BellRing } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { Button } from '@/components/ui/button'
import { extrasDoD100, resolverTeste } from '@/features/fichas/rolagens/modo'
import { definicaoDoSistema } from '@/features/fichas/sistemas/registro'
import { checkDoTeste, type TesteDaFicha } from '@/features/fichas/sistemas/tipos'
import { REGRA, temRegra } from '@/features/fichas/sistemas/coc/regrasDaMesa'
import { chaveDaCampanha, useOpcoesDeRegras, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { remendarFicha, useFicha, useFichas } from '@/lib/api/fichas'
import { isApiError } from '@/lib/api/problem'
import { chaveDoFeedDaBandeja, encerrarPedido } from '@/lib/api/rolagens'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import {
  classeDoNivel,
  comNivel,
  EXTRAS_DA_BANDEJA,
  ladoNoOposto,
  NOME_CURTO_DO_NIVEL,
  NOME_DA_DIFICULDADE,
  papelNoCombate,
  passou,
  resultadoDoOposto,
} from './niveis'
import { CardDoPedidoFu } from './CardDoPedidoFu'
import { TIPO_LIVRE } from './dadosLivres'
import { ehPedidoFu } from './pedidoFu'
import { BANDEJA_LIVRE, bonusDoTeste } from './regras'
import { useEnviarPelaBandeja } from './useEnviarPelaBandeja'

interface CardDoPedidoProps {
  campanha: DetalheDaCampanha
  meuId: string | undefined
  /** A ficha aberta na tela, se for da pessoa: é com ela que o chamado responde. */
  fichaId?: string
}

const idDoTeste = (t: TesteDaFicha) => `${t.categoria}:${t.key}`

/** Sistema sem catálogo: os testes saem só do `data`. */
const semCatalogo = () => undefined

/**
 * "O mestre pediu: <teste>", no topo da bandeja, para todos: os chamados com "aguardando" ou o
 * resultado. O chamado que ainda não rolou tem o botão com o próprio bônus (vale em qualquer modo
 * da mesa). O mestre vê a CD, ✓ ou ✗ de cada um e "Encerrar pedido". Some quando o pedido encerra.
 *
 * No Call of Cthulhu: a dificuldade (todos veem) e o nível de cada um, com ✓ ou ✗ pela
 * dificuldade; o combinado (uma rolagem, duas perícias, com o nível em cada) e o oposto (cada lado
 * rola o seu teste; o mestre, com um NPC; o card diz quem venceu). Quem responde pode pôr dados de
 * bônus ou de penalidade.
 *
 * Nos dados livres (qualquer sistema), o título é a fórmula, e quem foi chamado rola sem precisar de
 * ficha.
 */
export function CardDoPedido(props: CardDoPedidoProps) {
  const pedido = (props.campanha.tray ?? BANDEJA_LIVRE).rollRequest
  // O Fabula Ultima tem o card próprio (Opposed, Group, Iniciativa).
  if (pedido?.status === 'open' && ehPedidoFu(pedido))
    return <CardDoPedidoFu key={pedido.id} {...props} pedido={pedido} />
  return <CardDoPedidoComum {...props} />
}

function CardDoPedidoComum({ campanha, meuId, fichaId }: CardDoPedidoProps) {
  const queryClient = useQueryClient()
  const mestre = campanha.role === 'gm'
  const pedido = (campanha.tray ?? BANDEJA_LIVRE).rollRequest
  const eu = pedido?.targets.find((t) => t.userId === meuId)
  const pendente = !!eu && !eu.roll
  const livre = pedido?.check.type === TIPO_LIVRE

  // A ficha com que o chamado responde: a aberta na tela, se for dele; senão, a primeira dele.
  const fichas = useFichas(campanha.id)
  const minhas = (fichas.data ?? []).filter((f) => f.owner.userId === meuId)
  // O mestre no teste oposto escolhe o NPC com que rola.
  const [npcId, setNpcId] = useState<string | null>(null)
  const minha =
    minhas.find((f) => f.id === npcId) ?? minhas.find((f) => f.id === fichaId) ?? minhas[0] ?? null
  const [extras, setExtras] = useState(0)
  const ficha = useFicha(pendente && !livre && minha ? minha.id : '')
  const def = definicaoDoSistema(campanha.system.slug)
  const opcoesDeRegras = useOpcoesDeRegras(campanha.id, campanha.ruleOptions)
  const lidos = useMemo(
    () => (def && ficha.data ? def.lerDados(ficha.data.data) : undefined),
    [def, ficha.data],
  )
  // O conteúdo do sistema (catálogo) que os bônus usam; o sistema da campanha não muda.
  const catalogo = (def?.useCatalogo ?? semCatalogo)(lidos)
  // O teste que eu rolo: no oposto, o do meu lado.
  const esperado =
    pedido && meuId && ladoNoOposto(pedido, meuId) === 'b' ? pedido.check.opposed : pedido?.check
  // No combate, o meu papel (atacante ou defensor) e as opções: luta (e armas de corpo a corpo)
  // para atacar; Esquivar ou contra-atacar para defender.
  const meuPapel = pedido && meuId ? papelNoCombate(pedido, ladoNoOposto(pedido, meuId)) : null
  const [escolhaId, setEscolhaId] = useState<string | null>(null)
  // O React Compiler memoriza: a conta fica numa função simples.
  const { teste, segundo, opcoes } = (() => {
    if (!def || lidos === undefined || !esperado)
      return { teste: null, segundo: null, opcoes: [] as TesteDaFicha[] }
    const todos = def.testes(lidos, catalogo)
    const achar = (c: { type: string; key: string } | undefined) =>
      c ? (todos.find((t) => t.categoria === c.type && t.key === c.key) ?? null) : null
    if (meuPapel) {
      const opcoes = todos
        .filter((t) => t.combate === 'luta' || (meuPapel === 'defender' && t.combate === 'esquiva'))
        // Esquivar primeiro para quem defende.
        .sort((a, b) => Number(b.combate === 'esquiva') - Number(a.combate === 'esquiva'))
      const escolhido = opcoes.find((t) => idDoTeste(t) === escolhaId) ?? opcoes[0] ?? null
      return { teste: escolhido, segundo: null, opcoes }
    }
    return { teste: achar(esperado), segundo: achar(pedido?.check.second), opcoes: [] }
  })()
  const { enviar, rolando, erro, segundos, aguardando } = useEnviarPelaBandeja(campanha.id)
  const [encerrando, setEncerrando] = useState(false)

  if (!pedido || pedido.status !== 'open') return null

  const responder = () => {
    if (livre) {
      const { type, key } = pedido.check
      void enviar({
        description: 'Dados livres',
        formula: key,
        mode: 'normal',
        visibility: 'public',
        check: { type, key },
        rollRequestId: pedido.id,
      })
      return
    }
    if (!teste || !minha || !esperado) return
    const resolvido = resolverTeste(teste, 'normal')
    // Teste de Sanidade pedido com a perda: a resposta leva a mesma perda (o servidor a rola junto).
    const check = checkDoTeste({ ...teste, perdaDeSanidade: pedido.check.sanityLoss }) ?? {
      type: esperado.type,
      key: esperado.key,
    }
    const combinado =
      pedido.check.second && segundo?.alvo != null
        ? {
            second: {
              type: pedido.check.second.type,
              key: pedido.check.second.key,
              label: pedido.check.second.label,
              target: segundo.alvo,
            },
          }
        : {}
    const dados = lidos
    const oposto = !!pedido.check.opposed
    const fichaQueRolou = minha.id
    void enviar(
      {
        characterId: minha.id,
        description: pedido.check.second
          ? `${resolvido.descricao} + ${pedido.check.second.label}`
          : resolvido.descricao,
        formula: teste.formula,
        mode: resolvido.mode,
        visibility: 'public',
        // No combate vale o teste escolhido (perícia ou ataque com arma).
        check: meuPapel
          ? check
          : { ...check, type: esperado.type, key: esperado.key, ...combinado },
        rollRequestId: pedido.id,
        ...extrasDoD100(teste, extras),
      },
      (r) => {
        teste.aoRolar?.(r)
        const remendo =
          dados !== undefined ? def?.depoisDeRolar?.(dados, r, { oposto, npc: minha.isNpc }) : null
        if (remendo) void remendarFicha(fichaQueRolou, { data: remendo as Record<string, unknown> })
      },
    ).then((ok) => ok && setExtras(0))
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
      // Encerrado no meio (todos rolaram, outra aba): só busca de novo.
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

  const temCd = mestre && typeof pedido.dc === 'number'
  const dificuldade = pedido.check.difficulty
  const oposto = resultadoDoOposto(pedido, {
    lutaSemVencedor: temRegra(opcoesDeRegras, REGRA.lutaSemVencedor),
  })
  const meuNoOposto = pedido.check.opposed && meuId ? ladoNoOposto(pedido, meuId) : null
  const titulo = pedido.check.second
    ? `${pedido.check.label} + ${pedido.check.second.label}`
    : pedido.check.opposed
      ? `${pedido.check.label} × ${pedido.check.opposed.label}`
      : pedido.check.label
  return (
    <section className="bj-ped" aria-label={`Pedido do mestre: ${pedido.check.label}`}>
      <div className="bj-ped-cab">
        <span className="bj-ped-ico" aria-hidden="true">
          <BellRing size={18} strokeWidth={1.8} />
        </span>
        <div>
          <small>
            {pedido.blind
              ? 'O mestre pediu um teste cego'
              : pedido.check.combat
                ? 'Combate corpo a corpo'
                : pedido.check.opposed
                  ? 'O mestre pediu um teste oposto'
                  : pedido.check.second
                    ? 'O mestre pediu um teste combinado'
                    : livre
                      ? 'O mestre pediu dados livres'
                      : 'O mestre pediu'}
          </small>
          <b>{titulo}</b>
        </div>
        {dificuldade && (
          <span className="bj-ped-cd" title="A dificuldade pedida pelo mestre">
            {NOME_DA_DIFICULDADE[dificuldade]}
          </span>
        )}
        {pedido.check.sanityLoss && (
          <span className="bj-ped-cd num" title="A perda de Sanidade: sucesso/fracasso">
            SAN {pedido.check.sanityLoss}
          </span>
        )}
        {temCd && (
          <span className="bj-ped-cd num" title="Só você vê a CD">
            CD {pedido.dc}
          </span>
        )}
      </div>
      <ul className="bj-ped-l" aria-live="polite" aria-label="Quem foi chamado">
        {pedido.targets.map((t) => {
          const feito = !!t.roll
          const c = t.roll?.check
          const nivel = comNivel(c) ? c.level : null
          // Call of Cthulhu: passou se chegou à dificuldade (no combinado, nas duas perícias).
          const passouNoD100 =
            nivel && !pedido.check.opposed
              ? passou(nivel, dificuldade) && (!c?.second || passou(c.second.level, dificuldade))
              : null
          const resultado =
            temCd && feito
              ? t.success
                ? 'passou'
                : 'falhou'
              : passouNoD100 !== null
                ? passouNoD100
                  ? 'passou'
                  : 'falhou'
                : null
          const lado = pedido.check.opposed
            ? t.userId === pedido.check.opposed.userId
              ? pedido.check.opposed.label
              : pedido.check.label
            : null
          return (
            <li key={t.userId} className={cn(feito ? 'feito' : 'espera', resultado)}>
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
                {feito ? (t.roll?.total ?? (pedido.blind ? 'escondido' : '?')) : 'aguardando'}
                {nivel && (
                  <span className={cn('bj-ped-nv', classeDoNivel(nivel))}>
                    {' '}
                    {NOME_CURTO_DO_NIVEL[nivel]}
                    {c?.second && ` / ${NOME_CURTO_DO_NIVEL[c.second.level]}`}
                    {c?.sanityLoss && ` · −${c.sanityLoss.amount} SAN`}
                  </span>
                )}
                {resultado && (
                  <span aria-label={resultado === 'passou' ? ', passou' : ', falhou'}>
                    {resultado === 'passou' ? ' ✓' : ' ✗'}
                  </span>
                )}
              </span>
            </li>
          )
        })}
      </ul>

      {oposto && (
        <p className="bj-ped-venc" role="status">
          {oposto}
        </p>
      )}
      {pendente && mestre && meuNoOposto === 'b' && minhas.length > 1 && (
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
      {pendente && meuPapel && opcoes.length > 0 && (
        <>
          <span className="lb">
            {meuPapel === 'attacker' ? 'Você ataca com' : 'Você se defende com'}
          </span>
          <div className="bj-chips" role="group" aria-label="Com o que você rola">
            {opcoes.map((t) => (
              <button
                key={idDoTeste(t)}
                type="button"
                className="bj-chip"
                aria-pressed={teste ? idDoTeste(t) === idDoTeste(teste) : false}
                title={
                  t.combate === 'esquiva'
                    ? 'Esquivar: no empate, você escapa.'
                    : meuPapel === 'defender'
                      ? 'Contra-atacar: no empate, o atacante vence; se você vencer, acerta (sem dano extremo).'
                      : undefined
                }
                onClick={() => setEscolhaId(idDoTeste(t))}
              >
                {t.combate === 'luta' && meuPapel === 'defender' ? 'Contra-atacar: ' : ''}
                {t.label.replace(/^Ataque · /, '')} ({t.alvo}%)
              </button>
            ))}
          </div>
        </>
      )}
      {pendente && teste?.alvo != null && teste.categoria !== 'sanity' && (
        <div className="bj-modo" role="group" aria-label="Dados de bônus e de penalidade">
          {EXTRAS_DA_BANDEJA.map((m) => (
            <button
              key={m.id}
              type="button"
              className={m.classe}
              title={m.titulo}
              aria-label={m.titulo}
              aria-pressed={extras === m.id}
              onClick={() => setExtras(m.id)}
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
        (!minha && !livre ? (
          <p className="bj-vazio">
            {mestre
              ? 'Crie uma ficha de NPC para rolar o seu lado do teste.'
              : 'Você precisa de uma ficha nesta campanha para responder.'}
          </p>
        ) : (
          <Button
            type="button"
            className="bj-rolar"
            disabled={(!teste && !livre) || rolando || aguardando}
            onClick={responder}
          >
            {aguardando
              ? `AGUARDE ${segundos}s`
              : livre
                ? `ROLAR ${pedido.check.label.toUpperCase()}`
                : teste
                  ? `ROLAR ${teste.label.toUpperCase()} (${bonusDoTeste(teste)})`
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
