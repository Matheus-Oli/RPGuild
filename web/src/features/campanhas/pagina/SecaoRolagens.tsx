import { ChevronRight, Dices, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { Campo, Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { BotaoAplicarNoClock } from '@/features/rolagens/AplicarNoClock'
import { BotaoRevelar } from '@/features/rolagens/BotaoRevelar'
import { classeDoCheck, ehCheckFu, textoDoCheck } from '@/features/rolagens/checkFu'
import { fonteDaRolagem } from '@/features/rolagens/clockFu'
import { Faces } from '@/features/rolagens/Faces'
import { useMembros, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { useFichas } from '@/lib/api/fichas'
import { isApiError } from '@/lib/api/problem'
import {
  chaveDasRolagens,
  etiquetaDaVisibilidade,
  rolarLivre,
  useRolagens,
  type FiltrosDeRolagens,
  type Rolagem,
} from '@/lib/api/rolagens'
import { diaParaApi, horaDaRolagem, tituloDoDia, ultimosDias } from '@/lib/datas'
import { iniciais } from '@/lib/pessoas'
import { cn } from '@/lib/utils'
import { useQueryClient } from '@tanstack/react-query'
import { Abas } from './Abas'
import { ModalFiltroRolagens } from './ModalFiltroRolagens'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'

type AbaDeRolagens = 'minhas' | 'todas'

const MODOS = {
  advantage: { texto: 'vant.', cor: 'var(--azul-escuro)' },
  disadvantage: { texto: 'desv.', cor: 'var(--vinho)' },
} as const

/** O texto do que foi rolado: a descrição, o teste (a chave) ou nada. */
function testeDaRolagem(r: Rolagem): string {
  return r.description ?? r.check?.key ?? '—'
}

function LinhaDaRolagem({
  rolagem,
  livre,
  clocksDe,
}: {
  rolagem: Rolagem
  livre: boolean
  /** Fabula Ultima, o mestre: a campanha dos Clocks (mostra "Aplicar num Clock"). */
  clocksDe?: string
}) {
  const fonte = clocksDe ? fonteDaRolagem(rolagem) : null
  const modo = rolagem.mode === 'normal' ? null : MODOS[rolagem.mode]
  const etiqueta = etiquetaDaVisibilidade(rolagem)
  return (
    <li className="rl-linha">
      <span className="rl-pers">
        <span className="rl-av" aria-hidden="true">
          {livre || !rolagem.character ? (
            <Dices size={15} strokeWidth={1.6} />
          ) : (
            iniciais(rolagem.character.name)
          )}
        </span>
        <span className="rl-txt">
          <span>{livre || !rolagem.character ? 'Sem ficha' : rolagem.character.name}</span>
        </span>
      </span>
      <span className="rl-txt">
        <span>
          <LinkDaPessoa nick={rolagem.author.nick}>{rolagem.author.name}</LinkDaPessoa>
        </span>
      </span>
      <span className="rl-txt">
        <b>{testeDaRolagem(rolagem)}</b>
        {etiqueta && (
          <span className="rl-modo" style={{ color: 'var(--vinho)' }} title={etiqueta.dica}>
            {etiqueta.texto.toLowerCase()}
          </span>
        )}
        <BotaoRevelar rolagem={rolagem} />
        {ehCheckFu(rolagem.check) && (
          <small className={cn('rl-check', classeDoCheck(rolagem.check))}>
            {textoDoCheck(rolagem.check)}
          </small>
        )}
        {clocksDe && fonte && <BotaoAplicarNoClock campanhaId={clocksDe} fontes={[fonte]} />}
      </span>
      <span className="rl-dados">
        <span className="rl-form num">{rolagem.finalFormula}</span>
        {modo && (
          <span className="rl-modo" style={{ color: modo.cor }}>
            {modo.texto}
          </span>
        )}
        <Faces rolagem={rolagem} />
      </span>
      <b className="rl-total num">{rolagem.total ?? '—'}</b>
      <span className="rl-quando num">{horaDaRolagem(rolagem.createdAt)}</span>
    </li>
  )
}

/** As rolagens do dia (recolhidas ao entrar): as com ficha e, depois, o grupo "Rolagens livres". */
function GrupoDoDia({
  titulo,
  itens,
  clocksDe,
}: {
  titulo: string
  itens: Rolagem[]
  clocksDe?: string
}) {
  const [aberto, setAberto] = useState(false)
  const [livresAbertas, setLivresAbertas] = useState(true)
  const comFicha = itens.filter((r) => r.character)
  const livres = itens.filter((r) => !r.character)
  return (
    <div className="rl-grupo">
      <button
        type="button"
        className="rl-dia"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
      >
        <span className={cn('dc-chev', aberto && 'aberta')}>
          <ChevronRight aria-hidden="true" size={18} strokeWidth={1.8} />
        </span>
        <b className="num">{titulo}</b>
        <span className="rl-qtd num">{itens.length}</span>
      </button>
      <div className={cn('dc-sub', aberto && 'aberta')} inert={!aberto}>
        <div>
          <ul className="rl-lista">
            {comFicha.map((r) => (
              <LinhaDaRolagem key={r.id} rolagem={r} livre={false} clocksDe={clocksDe} />
            ))}
            {livres.length > 0 && (
              <li className="rl-subpasta">
                <button
                  type="button"
                  className="rl-dia rl-dia-sub"
                  onClick={() => setLivresAbertas((a) => !a)}
                  aria-expanded={livresAbertas}
                >
                  <span className={cn('dc-chev', livresAbertas && 'aberta')}>
                    <ChevronRight aria-hidden="true" size={18} strokeWidth={1.8} />
                  </span>
                  <b>Rolagens livres</b>
                  <span className="rl-qtd num">{livres.length}</span>
                </button>
                <div className={cn('dc-sub', livresAbertas && 'aberta')} inert={!livresAbertas}>
                  <div>
                    <ul className="rl-lista">
                      {livres.map((r) => (
                        <LinhaDaRolagem key={r.id} rolagem={r} livre clocksDe={clocksDe} />
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}

/** O que a API recusou na rolagem livre, no texto do campo. */
function erroDaRolagem(erro: unknown): string {
  if (!isApiError(erro)) return 'Não foi possível rolar agora. Tente de novo.'
  const { status, code, position, reason, retryAfterSeconds, detail, errors } = erro.problem
  if (status === 400 && typeof position === 'number') {
    return `Fórmula inválida na posição ${position}${typeof reason === 'string' ? `: ${reason}` : ''}.`
  }
  if (status === 409 && code === 'tray_paused') {
    return 'A bandeja está pausada. O mestre precisa liberá-la para você rolar.'
  }
  if (status === 409 && code === 'not_requested') {
    return 'A bandeja só aceita rolagens livres quando o mestre pede um teste.'
  }
  if (status === 429) {
    const segundos = typeof retryAfterSeconds === 'number' ? retryAfterSeconds : null
    return segundos
      ? `Aguarde ${segundos} s para rolar de novo.`
      : 'Aguarde um instante para rolar de novo.'
  }
  return (errors && Object.values(errors)[0]?.[0]) ?? detail ?? 'Não foi possível rolar agora.'
}

/** "Rolagem livre": uma fórmula e, se quiser, o que é. Sem o dado 3D (ele é da bandeja). */
function RolagemLivre({ campanhaId, aberta }: { campanhaId: string; aberta: boolean }) {
  const queryClient = useQueryClient()
  const [formula, setFormula] = useState('')
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [ultima, setUltima] = useState<Rolagem | null>(null)
  const [rolando, setRolando] = useState(false)

  const rolar = async (e: FormEvent) => {
    e.preventDefault()
    if (rolando) return
    if (!formula.trim()) {
      setErro('Escreva a fórmula, como 2d6+3.')
      return
    }
    setErro(null)
    setRolando(true)
    try {
      const rolagem = await rolarLivre(campanhaId, formula.trim(), motivo.trim() || null)
      setUltima(rolagem)
    } catch (e2) {
      setUltima(null)
      setErro(erroDaRolagem(e2))
    } finally {
      setRolando(false)
      void queryClient.invalidateQueries({ queryKey: chaveDasRolagens(campanhaId) })
    }
  }

  return (
    <div className={cn('rl-livre', aberta && 'ativo')} aria-hidden={!aberta} inert={!aberta}>
      <div>
        <form noValidate className="rl-livre-in" onSubmit={(e) => void rolar(e)}>
          <span className="flex self-center text-azul-escuro">
            <Dices aria-hidden="true" size={22} strokeWidth={1.6} />
          </span>
          <div className="min-w-[200px] flex-[1_1_220px]">
            <Campo id="rl-formula" rotulo="Fórmula" erro={erro ?? undefined}>
              <Entrada
                id="rl-formula"
                autoComplete="off"
                maxLength={100}
                placeholder="Ex.: 2d6+3, 1d20, 1d100"
                invalido={!!erro}
                value={formula}
                onChange={(e) => setFormula(e.target.value)}
              />
            </Campo>
          </div>
          <div className="min-w-[200px] flex-[1_1_220px]">
            <Campo id="rl-motivo" rotulo="O que é (opcional)">
              <Entrada
                id="rl-motivo"
                autoComplete="off"
                maxLength={120}
                placeholder="Ex.: Tesouro do baú"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
              />
            </Campo>
          </div>
          <Button type="submit" disabled={rolando}>
            {rolando ? 'ROLANDO…' : 'ROLAR'}
          </Button>
          {ultima && !erro && (
            <span role="status" className="rl-ultima basis-full">
              Saiu <b className="num">{ultima.total}</b> em{' '}
              <span className="num">{ultima.formula}</span>. Ficou em “Rolagens livres” de hoje.
            </span>
          )}
        </form>
      </div>
    </div>
  )
}

interface SecaoRolagensProps {
  detalhe: DetalheDaCampanha
  meuId: string | undefined
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
}

/**
 * Rolagens da campanha dos últimos 7 dias, em tabela por dia. O mestre alterna entre "Minhas" e
 * "Todas"; o jogador só vê as dele (a API garante). Carrega mais ao rolar até o fim.
 */
export function SecaoRolagens({ detalhe, meuId, aberta, onAlternar }: SecaoRolagensProps) {
  const mestre = detalhe.role === 'gm'
  const [aba, setAba] = useState<AbaDeRolagens>('minhas')
  const [filtros, setFiltros] = useState<FiltrosDeRolagens>({})
  const [filtroAberto, setFiltroAberto] = useState(false)
  const [livreAberta, setLivreAberta] = useState(false)

  const todas = mestre && aba === 'todas'
  // Mestre em "Minhas": as dele; em "Todas": o jogador escolhido, se houver. Jogador: a API força.
  const filtrosDaConsulta: FiltrosDeRolagens = {
    ...filtros,
    userId: mestre ? (todas ? filtros.userId : meuId) : undefined,
  }
  const rolagens = useRolagens(detalhe.id, filtrosDaConsulta)
  const fichas = useFichas(detalhe.id)
  const membros = useMembros(detalhe.id, mestre)

  const itens = rolagens.data?.pages.flatMap((p) => p.items) ?? []
  const grupos: { dia: string; titulo: string; itens: Rolagem[] }[] = []
  for (const r of itens) {
    const dia = diaParaApi(new Date(r.createdAt))
    const ultimo = grupos[grupos.length - 1]
    if (ultimo?.dia === dia) ultimo.itens.push(r)
    else grupos.push({ dia, titulo: tituloDoDia(r.createdAt), itens: [r] })
  }

  // Carrega a página seguinte quando o fim da tabela entra na tela.
  const fim = useRef<HTMLDivElement>(null)
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = rolagens
  useEffect(() => {
    const alvo = fim.current
    if (!alvo || !hasNextPage) return
    const olho = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting && !isFetchingNextPage) void fetchNextPage()
      },
      { rootMargin: '200px' },
    )
    olho.observe(alvo)
    return () => olho.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const personagens = (fichas.data ?? [])
    .filter((f) => !mestre || todas || f.owner.userId === meuId)
    .map((f) => ({ id: f.id, texto: f.name }))
  const jogadores = todas
    ? (membros.data ?? []).map((m) => ({ id: m.userId, texto: m.name }))
    : null

  const chips: { chave: keyof FiltrosDeRolagens; tipo: string; texto: string }[] = []
  if (filtros.characterId) {
    chips.push({
      chave: 'characterId',
      tipo: 'Personagem',
      texto: personagens.find((p) => p.id === filtros.characterId)?.texto ?? 'ficha',
    })
  }
  if (todas && filtros.userId) {
    chips.push({
      chave: 'userId',
      tipo: 'Jogador',
      texto: jogadores?.find((j) => j.id === filtros.userId)?.texto ?? 'jogador',
    })
  }
  if (filtros.date) {
    chips.push({
      chave: 'date',
      tipo: 'Dia',
      texto: ultimosDias().find((d) => d.id === filtros.date)?.texto ?? filtros.date,
    })
  }
  if (filtros.free) chips.push({ chave: 'free', tipo: 'Rolagens', texto: 'livres' })
  if (filtros.search?.trim()) {
    chips.push({ chave: 'search', tipo: 'Teste', texto: filtros.search.trim() })
  }

  const tirar = (chave: keyof FiltrosDeRolagens) =>
    setFiltros((f) => {
      const nova = { ...f }
      delete nova[chave]
      return nova
    })

  const trocarAba = (nova: AbaDeRolagens) => {
    setAba(nova)
    setFiltros((f) => ({ ...f, userId: undefined, characterId: undefined }))
  }

  return (
    <Secao id="rolagens" titulo="Rolagens" aberta={aberta} onAlternar={onAlternar}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {mestre ? (
          <Abas
            rotulo="Filtrar rolagens"
            abas={[
              { id: 'minhas', rotulo: 'Minhas rolagens' },
              { id: 'todas', rotulo: 'Todas as rolagens' },
            ]}
            atual={aba}
            onTrocar={trocarAba}
          />
        ) : (
          <span />
        )}
        <div className="flex flex-wrap gap-2.5">
          {!todas && (
            <button
              type="button"
              className={cn('rl-filtro', livreAberta && 'ativo')}
              onClick={() => setLivreAberta((a) => !a)}
              aria-expanded={livreAberta}
            >
              <Dices aria-hidden="true" size={18} strokeWidth={1.7} />
              <span>Rolagem livre</span>
            </button>
          )}
          <button
            type="button"
            className={cn('rl-filtro', chips.length > 0 && 'ativo')}
            onClick={() => setFiltroAberto(true)}
            aria-haspopup="dialog"
            aria-label="Filtrar rolagens"
          >
            <SlidersHorizontal aria-hidden="true" size={18} strokeWidth={1.7} />
            <span>Filtrar</span>
            {chips.length > 0 && <span className="rl-badge num">{chips.length}</span>}
          </button>
        </div>
      </div>

      {!todas && <RolagemLivre campanhaId={detalhe.id} aberta={livreAberta} />}

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <button
              key={c.chave}
              type="button"
              className="rl-chip-ativo"
              onClick={() => tirar(c.chave)}
              aria-label={`Remover filtro ${c.tipo} ${c.texto}`}
            >
              <span className="text-muted-foreground">{c.tipo}:</span> {c.texto}
              <X aria-hidden="true" size={14} strokeWidth={1.8} />
            </button>
          ))}
          <button type="button" className="lat-mini" onClick={() => setFiltros({})}>
            Limpar filtros
          </button>
        </div>
      )}

      {rolagens.isError && !rolagens.data && (
        <p className="m-0 text-muted-foreground">
          Não foi possível carregar as rolagens. Tente de novo.
        </p>
      )}
      {rolagens.data && (
        <div className="rl-tabela fx-lista">
          <div className="rl-cab rl-cols" aria-hidden="true">
            <span>Personagem</span>
            <span>Jogador</span>
            <span>Teste</span>
            <span>Dados</span>
            <span className="text-right">Total</span>
            <span className="text-right">Hora</span>
          </div>
          {grupos.map((g) => (
            <GrupoDoDia
              key={g.dia}
              titulo={g.titulo}
              itens={g.itens}
              clocksDe={mestre && detalhe.system.slug === 'fu' ? detalhe.id : undefined}
            />
          ))}
          {grupos.length === 0 && (
            <div className="px-5 py-8 text-center text-muted-foreground">
              <b className="text-tinta">Nenhuma rolagem encontrada</b>
              <br />
              {chips.length > 0
                ? 'Ajuste ou limpe os filtros.'
                : 'As rolagens dos últimos 7 dias aparecem aqui.'}
            </div>
          )}
        </div>
      )}
      <div ref={fim} className="flex justify-center">
        {hasNextPage && (
          <Button
            type="button"
            size="linha"
            disabled={isFetchingNextPage}
            onClick={() => void fetchNextPage()}
          >
            {isFetchingNextPage ? 'CARREGANDO…' : 'CARREGAR MAIS'}
          </Button>
        )}
      </div>

      <ModalFiltroRolagens
        aberto={filtroAberto}
        onFechar={() => setFiltroAberto(false)}
        filtros={filtros}
        onMudar={setFiltros}
        personagens={personagens}
        jogadores={jogadores}
        dias={ultimosDias()}
      />
    </Secao>
  )
}
