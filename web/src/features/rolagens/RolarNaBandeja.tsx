import { useQueryClient } from '@tanstack/react-query'
import { EyeOff, Minus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { definicaoDoSistema } from '@/features/fichas/sistemas/registro'
import {
  checkDoTeste,
  type CategoriaDoTeste,
  type TesteDaFicha,
} from '@/features/fichas/sistemas/tipos'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { useFicha, useFichas } from '@/lib/api/fichas'
import { isApiError } from '@/lib/api/problem'
import { rolarPelaBandeja, type ModoDaRolagem, type RolagemPelaBandeja } from '@/lib/api/rolagens'
import { cn } from '@/lib/utils'
import { useBandeja } from './estado'
import { formulaValida } from './formula'
import { BANDEJA_LIVRE, conferirBandeja, erroAoRolar } from './regras'

/** Espera entre rolagens de bandeja (a API confere; aqui é só para o botão). */
const ESPERA_MS = 4000
const MAXIMO_DE_DADOS_LIVRES = 12

const GRUPOS: { id: string; nome: string; categorias: CategoriaDoTeste[] }[] = [
  { id: 'pericias', nome: 'Perícias', categorias: ['skill'] },
  { id: 'atributos', nome: 'Atributos', categorias: ['ability'] },
  { id: 'salvaguardas', nome: 'Salvaguardas', categorias: ['saving_throw'] },
  { id: 'ataques', nome: 'Ataques', categorias: ['attack', 'damage'] },
  { id: 'outros', nome: 'Outros', categorias: ['initiative', 'spell', 'other'] },
]

const LADOS = [4, 6, 8, 10, 12, 20, 100] as const
type Lado = (typeof LADOS)[number]
const SEM_DADOS = Object.fromEntries(LADOS.map((l) => [l, 0])) as Record<Lado, number>

const MODOS: { id: ModoDaRolagem; rotulo: string; classe: string }[] = [
  { id: 'normal', rotulo: 'NORMAL', classe: 'm-n' },
  { id: 'advantage', rotulo: 'VANTAGEM', classe: 'm-v' },
  { id: 'disadvantage', rotulo: 'DESVANT.', classe: 'm-d' },
]

/** O instante daqui a `ms` milissegundos. */
const daquiA = (ms: number) => Date.now() + ms

const idDoTeste = (t: TesteDaFicha) => `${t.categoria}:${t.key}`

/** "+5" de "1d20+5" (o bônus do d20); a fórmula inteira nos outros. */
const bonusDoTeste = (t: TesteDaFicha) =>
  t.usaD20 ? t.formula.replace(/^1d20/, '').replace('-', '−') || '+0' : t.formula

/** A fórmula dos dados livres: "2d6+1d20+3". */
function formulaLivre(dados: Record<Lado, number>, modificador: number) {
  const termos = LADOS.filter((l) => dados[l] > 0).map((l) => `${dados[l]}d${l}`)
  if (!termos.length) return ''
  const mod = modificador ? `${modificador > 0 ? '+' : '-'}${Math.abs(modificador)}` : ''
  return termos.join('+') + mod
}

/** Os segundos que faltam até `ate`, contando para baixo. */
function useSegundosAte(ate: number) {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (ate <= Date.now()) return
    const relogio = window.setInterval(() => {
      const t = Date.now()
      setAgora(t)
      if (t >= ate) window.clearInterval(relogio)
    }, 250)
    return () => window.clearInterval(relogio)
  }, [ate])
  return Math.max(0, Math.ceil((ate - agora) / 1000))
}

interface RolarNaBandejaProps {
  campanha: DetalheDaCampanha
  meuId: string | undefined
}

/**
 * Rolar pela bandeja: "Da ficha" (as fichas da pessoa; o mestre, os NPCs dele) com os `testes` do
 * sistema, ou "Dados livres" (até 12 dados e modificador). O mestre pode deixar a próxima rolagem
 * oculta. Depois de rolar, 4 s de espera ("AGUARDE Xs"; no 429, o tempo da API). O que a pessoa
 * montou continua lá quando dá erro.
 */
export function RolarNaBandeja({ campanha, meuId }: RolarNaBandejaProps) {
  const queryClient = useQueryClient()
  const mestre = campanha.role === 'gm'
  const def = definicaoDoSistema(campanha.system.slug)
  const [aba, setAba] = useState<'ficha' | 'livre'>('ficha')
  const [oculta, setOculta] = useState(false)
  const [esperaAte, setEsperaAte] = useState(0)
  const segundos = useSegundosAte(esperaAte)
  const [rolando, setRolando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  // Da ficha: só as que a API deixa rolar (as da pessoa; para o mestre, os NPCs).
  const fichas = useFichas(campanha.id)
  const minhas = (fichas.data ?? []).filter((f) => f.owner.userId === meuId)
  const [fichaId, setFichaId] = useState<string | null>(null)
  const fichaEscolhida = minhas.find((f) => f.id === fichaId)?.id ?? minhas[0]?.id ?? ''
  const ficha = useFicha(fichaEscolhida)
  const testes = useMemo(
    () => (def && ficha.data ? def.testes(def.lerDados(ficha.data.data)) : []),
    [def, ficha.data],
  )
  const [grupo, setGrupo] = useState(GRUPOS[0].id)
  const doGrupo = testes.filter((t) =>
    GRUPOS.find((g) => g.id === grupo)?.categorias.includes(t.categoria),
  )
  const [testeId, setTesteId] = useState<string | null>(null)
  const teste = doGrupo.find((t) => idDoTeste(t) === testeId) ?? null
  const [modo, setModo] = useState<ModoDaRolagem>('normal')

  // Dados livres.
  const [dados, setDados] = useState(SEM_DADOS)
  const [modificador, setModificador] = useState('')
  const totalDeDados = LADOS.reduce((s, l) => s + dados[l], 0)
  const mod = Number.parseInt(modificador.replace('−', '-'), 10) || 0
  const formula = formulaLivre(dados, mod)
  const livreValida = !!formula && formulaValida(formula)

  const pronto = aba === 'ficha' ? !!teste : livreValida
  const aguardando = segundos > 0

  const mudarDado = (lado: Lado, passo: 1 | -1) =>
    setDados((d) => {
      if (passo > 0 && totalDeDados >= MAXIMO_DE_DADOS_LIVRES) return d
      return { ...d, [lado]: Math.max(0, d[lado] + passo) }
    })

  const rolar = async () => {
    if (!pronto || aguardando || rolando) return
    const check = aba === 'ficha' && teste ? checkDoTeste(teste) : null
    const { aviso, rollRequestId } = conferirBandeja(
      campanha.tray ?? BANDEJA_LIVRE,
      meuId,
      mestre,
      check,
    )
    if (aviso) {
      setErro(aviso)
      return
    }
    const corpo: RolagemPelaBandeja =
      aba === 'ficha' && teste
        ? {
            characterId: fichaEscolhida,
            description: teste.label,
            formula: teste.formula,
            mode: teste.usaD20 ? modo : 'normal',
            visibility: mestre && oculta ? 'gm_hidden' : 'public',
            ...(check ? { check } : {}),
            ...(rollRequestId ? { rollRequestId } : {}),
          }
        : { formula, mode: 'normal', visibility: mestre && oculta ? 'gm_hidden' : 'public' }

    setRolando(true)
    setErro(null)
    try {
      const r = await rolarPelaBandeja(campanha.id, corpo)
      setEsperaAte(daquiA(ESPERA_MS))
      if (aba === 'ficha' && teste?.usaD20) setModo('normal')
      setOculta(false)
      void useBandeja.getState().pote?.animar(r)
    } catch (e) {
      if (isApiError(e) && e.status === 429) {
        const { retryAfterSeconds } = e.problem
        setEsperaAte(
          daquiA(typeof retryAfterSeconds === 'number' ? retryAfterSeconds * 1000 : ESPERA_MS),
        )
        return
      }
      setErro(erroAoRolar(e, corpo.formula))
      if (isApiError(e) && e.status === 409)
        void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanha.id), exact: true })
    } finally {
      setRolando(false)
    }
  }

  const rotuloDoBotao = aguardando
    ? `AGUARDE ${segundos}s`
    : aba === 'ficha'
      ? teste
        ? `ROLAR ${teste.label.toUpperCase()}`
        : 'ESCOLHA O QUE ROLAR'
      : formula
        ? `ROLAR ${formula.toUpperCase()}`
        : 'ESCOLHA OS DADOS'

  return (
    <>
      {/* TODO(r3): no modo "só quando pedido", o seletor some e aparece o aviso (bj-aviso). */}
      <div className="bj-abas" role="tablist" aria-label="Tipo de rolagem">
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'ficha'}
          onClick={() => setAba('ficha')}
        >
          Da ficha
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'livre'}
          onClick={() => setAba('livre')}
        >
          Dados livres
        </button>
        {/* TODO(r3): a aba "Pedir teste" do mestre entra aqui. */}
      </div>

      {aba === 'ficha' ? (
        <div className="bj-bloco" role="tabpanel" aria-label="Da ficha">
          {!def ? (
            <p className="bj-vazio">Este sistema ainda não tem ficha no RPGuild.</p>
          ) : fichas.isPending ? (
            <p className="bj-vazio">Carregando as fichas…</p>
          ) : !minhas.length ? (
            <p className="bj-vazio">
              {mestre
                ? 'Você ainda não tem NPCs nesta campanha. Use os dados livres.'
                : 'Você ainda não tem ficha nesta campanha. Use os dados livres.'}
            </p>
          ) : (
            <>
              {minhas.length > 1 && (
                <>
                  <span className="lb">Ficha</span>
                  <div className="bj-chips" role="group" aria-label="Ficha">
                    {minhas.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className="bj-chip"
                        aria-pressed={f.id === fichaEscolhida}
                        onClick={() => {
                          setFichaId(f.id)
                          setTesteId(null)
                        }}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <span className="lb">O que rolar</span>
              <div className="bj-chips" role="group" aria-label="Categoria">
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
              {ficha.isPending ? (
                <p className="bj-vazio">Carregando a ficha…</p>
              ) : doGrupo.length ? (
                <div className="bj-testes" role="group" aria-label="Teste">
                  {doGrupo.map((t) => (
                    <button
                      key={idDoTeste(t)}
                      type="button"
                      className="bj-teste"
                      aria-pressed={testeId === idDoTeste(t)}
                      onClick={() => setTesteId(idDoTeste(t))}
                    >
                      <span>{t.label}</span>
                      <b className="num">{bonusDoTeste(t)}</b>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="bj-vazio">Nada para rolar aqui nesta ficha.</p>
              )}
              {teste?.usaD20 && (
                <div className="bj-modo" role="group" aria-label="Próxima rolagem de d20">
                  {MODOS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={m.classe}
                      aria-pressed={modo === m.id}
                      onClick={() => setModo(m.id)}
                    >
                      {m.rotulo}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="bj-bloco" role="tabpanel" aria-label="Dados livres">
          <div className="bj-dados">
            {LADOS.map((l) => (
              <span key={l} className="bj-d-w">
                <button
                  type="button"
                  className="bj-d"
                  aria-label={`Adicionar d${l}${dados[l] ? ` (${dados[l]} no total)` : ''}`}
                  title="Clique para adicionar · botão direito para tirar"
                  disabled={totalDeDados >= MAXIMO_DE_DADOS_LIVRES}
                  onClick={() => mudarDado(l, 1)}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    mudarDado(l, -1)
                  }}
                >
                  d{l}
                  {dados[l] > 0 && (
                    <span className="bj-d-n num" aria-hidden="true">
                      {dados[l]}
                    </span>
                  )}
                </button>
                {dados[l] > 0 && (
                  <button
                    type="button"
                    className="bj-d-tirar"
                    aria-label={`Tirar um d${l}`}
                    onClick={() => mudarDado(l, -1)}
                  >
                    <Minus aria-hidden="true" size={12} strokeWidth={2.4} />
                  </button>
                )}
              </span>
            ))}
          </div>
          <div className="bj-linha">
            <label className="lb" htmlFor="bj-mod">
              Modificador
            </label>
            <input
              id="bj-mod"
              className="bj-mod num"
              inputMode="numeric"
              placeholder="+0"
              maxLength={4}
              value={modificador}
              onChange={(e) => setModificador(e.target.value.replace(/[^0-9+\-−]/g, ''))}
            />
            <span className="bj-pq">
              {totalDeDados}/{MAXIMO_DE_DADOS_LIVRES} dados
            </span>
            <button
              type="button"
              className="bj-link"
              style={{ marginLeft: 'auto' }}
              onClick={() => {
                setDados(SEM_DADOS)
                setModificador('')
              }}
            >
              Limpar
            </button>
          </div>
        </div>
      )}

      {mestre && (
        <button
          type="button"
          className="bj-oc"
          aria-pressed={oculta}
          onClick={() => setOculta((o) => !o)}
        >
          <EyeOff aria-hidden="true" size={18} strokeWidth={1.8} />
          <span>
            <b>Oculta (só o mestre vê)</b>
            <small>A mesa vê que você rolou e quais dados, sem os números.</small>
          </span>
          <span className="bj-sw" aria-hidden="true" />
        </button>
      )}

      {erro && (
        <p className="bj-erro" role="alert">
          {erro}
        </p>
      )}

      <Button
        type="button"
        className={cn('bj-rolar', aguardando && 'aguardando')}
        disabled={!pronto || aguardando || rolando}
        aria-live="polite"
        onClick={() => void rolar()}
      >
        {rotuloDoBotao}
      </Button>
    </>
  )
}
