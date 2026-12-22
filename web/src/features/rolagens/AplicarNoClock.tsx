import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock as IconeDoClock } from 'lucide-react'
import { useId, useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { RelogioDoClock } from '@/features/campanhas/clocks/RelogioDoClock'
import { NOME_DO_TIPO } from '@/features/campanhas/clocks/textos'
import { avancarClock, chaveDosClocks, useClocks, type Clock } from '@/lib/api/clocks'
import { consultaDaFicha } from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { lerDados as lerDadosFu } from '@/features/fichas/sistemas/fu/dados'
import { terioformaDoRelogio } from '@/features/fichas/sistemas/fu/techno/terioformas'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import {
  contaDoAvanco,
  podeGastarOportunidade,
  type ContarComo,
  type FonteDoAvanco,
} from './clockFu'

/**
 * Fabula Ultima, só o mestre: o botão "Aplicar num Clock" de um Check (no histórico e na bandeja).
 * Abre a ajuda de avanço com a conta do livro; nada muda sem ele confirmar.
 */
export function BotaoAplicarNoClock({
  campanhaId,
  fontes,
  className,
}: {
  campanhaId: string
  fontes: FonteDoAvanco[]
  className?: string
}) {
  const [aberto, setAberto] = useState(false)
  if (!fontes.length) return null
  return (
    <>
      <button
        type="button"
        className={cn('coc-acao ck-aplicar', className)}
        title="Usar este teste para preencher ou apagar seções de um relógio"
        onClick={(e) => {
          e.stopPropagation()
          setAberto(true)
        }}
      >
        <IconeDoClock aria-hidden="true" size={14} strokeWidth={2} /> Aplicar num relógio
      </button>
      {aberto && (
        <ModalAplicarNoClock
          campanhaId={campanhaId}
          fontes={fontes}
          onFechar={() => setAberto(false)}
        />
      )}
    </>
  )
}

type Sentido = 'preencher' | 'apagar'

const contarDoTipo = (c: Clock | undefined): ContarComo =>
  c?.type === 'threat' ? 'falha' : 'sucesso'

function ModalAplicarNoClock({
  campanhaId,
  fontes,
  onFechar,
}: {
  campanhaId: string
  fontes: FonteDoAvanco[]
  onFechar: () => void
}) {
  const queryClient = useQueryClient()
  const id = useId()
  const clocks = useClocks(campanhaId)
  const lista = clocks.data ?? []
  const [indiceDaFonte, setIndiceDaFonte] = useState(0)
  const [clockId, setClockId] = useState('')
  const clock = lista.find((c) => c.id === clockId) ?? lista[0]
  const [contar, setContar] = useState<ContarComo | null>(null)
  const [sentido, setSentido] = useState<Sentido>('preencher')
  const fonte = fontes[indiceDaFonte] ?? fontes[0]
  const [gastar, setGastar] = useState<boolean | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  // Sem escolha do mestre, a conta segue o tipo do Clock e a Opportunity anotada.
  const contarFinal = contar ?? contarDoTipo(clock)
  const podeGastar = podeGastarOportunidade(fonte, contarFinal)
  const gastarFinal =
    podeGastar && (gastar ?? (contarFinal === 'sucesso' && fonte.oportunidadeProgress))
  // Dinamotéria e Taquitéria (Mutante): sucesso com VIG ou DES mexe 1 seção a mais.
  const fichaQueRolou = useQuery(consultaDaFicha(fonte.fichaId ?? ''))
  const terioforma = (() => {
    const bruto = fichaQueRolou.data?.data
    if (!bruto || bruto.system !== 'fu' || !fonte.atributos) return null
    return terioformaDoRelogio(lerDadosFu(bruto).mutant.active, fonte.atributos)
  })()
  const conta = contaDoAvanco(fonte, contarFinal, gastarFinal, terioforma)
  const delta = sentido === 'preencher' ? conta.secoes : -conta.secoes
  const depois = clock ? Math.min(clock.sections, Math.max(0, clock.filled + delta)) : 0
  const mudaAlgo = !!clock && conta.secoes > 0 && depois !== clock.filled

  const aplicar = async () => {
    if (!clock || !mudaAlgo) return
    setErro(null)
    setEnviando(true)
    try {
      const novo = await avancarClock(campanhaId, clock.id, delta)
      queryClient.setQueryData<Clock[]>(chaveDosClocks(campanhaId), (velha) =>
        velha?.map((c) => (c.id === novo.id ? novo : c)),
      )
      avisar(`${novo.name}: ${novo.filled}/${novo.sections}.`)
      onFechar()
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setEnviando(false)
    }
  }

  const fechar = () => {
    if (!enviando) onFechar()
  }

  return (
    <Modal aberto onFechar={fechar} rotuloId={`${id}-t`} className="max-w-[520px]">
      <AreaDeRolagem>
        <div className="flex flex-col gap-3.5 p-7 max-lg:p-5" onClick={(e) => e.stopPropagation()}>
          <h2 id={`${id}-t`} className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Aplicar num relógio
          </h2>
          {fontes.length > 1 ? (
            <>
              <span className="text-muted-foreground">Teste</span>
              <Escolha
                rotulo="Teste"
                opcoes={fontes.map((f, i) => ({ valor: String(i), rotulo: f.rotulo }))}
                valor={String(indiceDaFonte)}
                formato="botoes"
                aoMudar={(v) => {
                  setIndiceDaFonte(Number(v))
                  setGastar(null)
                }}
              />
            </>
          ) : (
            <p className="m-0">
              <b>{fonte.rotulo}</b>
            </p>
          )}
          <p className="m-0 text-muted-foreground">{resumoDaFonte(fonte)}</p>

          {clocks.isPending && <p className="m-0 text-muted-foreground">Carregando os relógios…</p>}
          {clocks.isSuccess && !lista.length && (
            <AvisoDoFormulario tipo="erro">
              Nenhum relógio na campanha. Crie um na seção Relógios da página da campanha.
            </AvisoDoFormulario>
          )}
          {clock && (
            <>
              <span className="text-muted-foreground">Relógio</span>
              <Escolha
                rotulo="Relógio"
                opcoes={lista.map((c) => ({
                  valor: c.id,
                  rotulo: c.name,
                  detalhe: `${c.filled}/${c.sections}`,
                }))}
                valor={clock.id}
                formato="lista"
                aoMudar={(v) => {
                  setClockId(v)
                  setContar(null)
                  setGastar(null)
                }}
              />
              <span className="text-muted-foreground">Contar</span>
              <Escolha
                rotulo="Contar"
                opcoes={[
                  { valor: 'sucesso', rotulo: 'O sucesso' },
                  { valor: 'falha', rotulo: 'A falha' },
                ]}
                valor={contarFinal}
                formato="botoes"
                aoMudar={(v) => {
                  setContar(v as ContarComo)
                  setGastar(null)
                }}
              />
              <span className="text-muted-foreground">Seções</span>
              <Escolha
                rotulo="Preencher ou apagar"
                opcoes={[
                  { valor: 'preencher', rotulo: 'Preencher' },
                  { valor: 'apagar', rotulo: 'Apagar' },
                ]}
                valor={sentido}
                formato="botoes"
                aoMudar={(v) => setSentido(v as Sentido)}
              />
              {podeGastar && (
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    className="ck-caixa"
                    checked={gastarFinal}
                    onChange={(e) => setGastar(e.target.checked)}
                  />
                  <span>
                    Gastar a oportunidade (+2)
                    {contarFinal === 'falha' && ' (a da oposição, na falha crítica)'}
                  </span>
                </label>
              )}

              <div className="ck-previa">
                <RelogioDoClock secoes={clock.sections} preenchidas={depois} tipo={clock.type} />
                <div className="flex flex-col gap-1">
                  {conta.secoes > 0 ? (
                    <span>
                      {conta.partes.join(' + ')} ={' '}
                      <b className="num">
                        {conta.secoes} {conta.secoes === 1 ? 'seção' : 'seções'}
                      </b>
                    </span>
                  ) : (
                    <span>
                      {contarFinal === 'sucesso'
                        ? 'O teste não passou: contando o sucesso, nada muda.'
                        : 'O teste passou: contando a falha, nada muda.'}
                    </span>
                  )}
                  <span className="text-muted-foreground">
                    {clock.name} ({NOME_DO_TIPO[clock.type]}):{' '}
                    <span className="num">
                      {clock.filled}/{clock.sections} → {depois}/{clock.sections}
                    </span>
                  </span>
                </div>
              </div>
            </>
          )}

          {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
          <div className="mt-1 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" variant="perigo" onClick={fechar} disabled={enviando}>
              CANCELAR
            </Button>
            <Button type="button" disabled={enviando || !mudaAlgo} onClick={() => void aplicar()}>
              {enviando ? 'APLICANDO…' : 'APLICAR'}
            </Button>
          </div>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}

/** "Passou por 4 · Critical" / "Não passou (ficou 3 abaixo) · Fumble". */
function resumoDaFonte(f: FonteDoAvanco) {
  const margem =
    f.margem === 0
      ? 'empatou'
      : f.margem > 0
        ? `ficou ${f.margem} acima`
        : `ficou ${-f.margem} abaixo`
  return [
    `${f.passou ? 'Passou' : 'Não passou'} (${margem})`,
    f.critical ? 'Sucesso crítico' : '',
    f.fumble ? 'Falha crítica' : '',
    f.critical && f.oportunidadeProgress ? 'Oportunidade: Progresso' : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
