import { GraduationCap } from 'lucide-react'
import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { Rolagem } from '@/lib/api/rolagens'
import { useEdicao } from '../../../componentes/edicao'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import type { TesteDaFicha } from '../../tipos'
import type { DadosCoc, Pericia } from '../dados'
import {
  aplicarDesenvolvimento,
  ehCriatura,
  melhorou,
  periciasMarcadas,
  type MelhoriaDaPericia,
  type PericiaMarcada,
} from '../regras'
import { REGRA, useRegrasDoCoc } from '../regrasDaMesa'
import { NOME_DA_PERICIA, nomeDaOutraPericia } from '../textos'
import { useCoc } from '../useCoc'

/** Uma rolagem da fase pela ficha (vai para o histórico e a bandeja, como as outras). */
const rolagemDaFase = (key: string, label: string, formula: string): TesteDaFicha => ({
  categoria: 'other',
  key,
  label,
  formula,
  usaD20: false,
})

/** Os valores dos dados, termo a termo, na ordem da fórmula. */
const dadosPorTermo = (r: Rolagem) =>
  r.results.filter((t) => t.dice?.length).map((t) => (t.dice ?? []).map((d) => d.value))

function nomeDaMarcada(d: DadosCoc, p: PericiaMarcada) {
  if (!p.outra) return NOME_DA_PERICIA[p.chave as Pericia]
  const o = d.otherSkills.find((x) => x.id === p.chave)
  return o ? nomeDaOutraPericia(o.group, o.name) : 'Perícia'
}

interface Resultado {
  pericias: MelhoriaDaPericia[]
  sorte: { antes: number; d100: number; ganho: number } | null
  sanidade: number
  noventa: string[]
}

/**
 * A fase de desenvolvimento (livro, p. 94–96 e 99): rola um d100 por perícia marcada (e pela Sorte,
 * com a regra), depois 1D10 para cada uma que melhorou e 2D6 de Sanidade para cada perícia que
 * chegou a 90. Tudo no servidor, pela ficha; o resultado é aplicado na hora e vai para o registro.
 */
function useFaseDeDesenvolvimento() {
  const { dados, mudarDados, ficha } = useCoc()
  const { rolar } = useRolarNaFicha()
  const { tem, fase } = useRegrasDoCoc(ficha.campaignId)
  const comSorte = tem(REGRA.recuperarSorte)
  const [rolando, setRolando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [resultado, setResultado] = useState<Resultado | null>(null)

  const fazer = async () => {
    const marcadas = periciasMarcadas(dados)
    setRolando(true)
    setErro(null)
    try {
      const partes = [marcadas.length ? `${marcadas.length}d100` : '', comSorte ? '1d100' : '']
      const formula = partes.filter(Boolean).join('+')
      if (!formula) return
      const r1 = await rolar(
        rolagemDaFase('development', 'Fase de desenvolvimento: verificações (1D100)', formula),
      )
      if (!r1) throw new Error('A rolagem não saiu.')
      const termos1 = dadosPorTermo(r1)
      const d100s = marcadas.length ? (termos1[0] ?? []) : []
      const d100DaSorte = comSorte ? (termos1.at(-1)?.[0] ?? 0) : null
      const subiram = marcadas.filter((p, i) => melhorou(p.valor, d100s[i] ?? 0))
      const sorteSubiu = d100DaSorte != null && melhorou(dados.luck.current, d100DaSorte)
      const quantos = subiram.length + (sorteSubiu ? 1 : 0)
      let d10s: number[] = []
      if (quantos) {
        const r2 = await rolar(
          rolagemDaFase(
            'development',
            'Fase de desenvolvimento: melhorias (1D10)',
            `${quantos}d10`,
          ),
        )
        if (!r2) throw new Error('A rolagem das melhorias não saiu.')
        d10s = dadosPorTermo(r2)[0] ?? []
      }
      const ganhos = new Map(subiram.map((p, i) => [p.chave, d10s[i] ?? 0]))
      const pericias: MelhoriaDaPericia[] = marcadas.map((p, i) => ({
        ...p,
        d100: d100s[i] ?? 0,
        ganho: ganhos.get(p.chave) ?? 0,
      }))
      const noventa = pericias.filter((p) => p.valor < 90 && p.valor + p.ganho >= 90)
      let sanidade = 0
      if (noventa.length) {
        const r3 = await rolar(
          rolagemDaFase(
            'development',
            'Fase de desenvolvimento: Sanidade por perícia em 90 (2D6)',
            `${noventa.length * 2}d6`,
          ),
        )
        sanidade = r3?.total ?? 0
      }
      const sorte =
        d100DaSorte != null
          ? {
              antes: dados.luck.current,
              d100: d100DaSorte,
              ganho: sorteSubiu ? (d10s[subiram.length] ?? 0) : 0,
            }
          : null
      const nomes90 = noventa.map((p) => nomeDaMarcada(dados, p))
      const texto = [
        ...pericias.map((p) =>
          p.ganho
            ? `${nomeDaMarcada(dados, p)} ${p.valor} → ${p.valor + p.ganho}`
            : `${nomeDaMarcada(dados, p)} ficou em ${p.valor}`,
        ),
        ...(sorte
          ? [
              sorte.ganho
                ? `Sorte ${sorte.antes} → ${Math.min(99, sorte.antes + sorte.ganho)}`
                : `Sorte ficou em ${sorte.antes}`,
            ]
          : []),
        ...(sanidade ? [`Sanidade +${sanidade} (${nomes90.join(', ')} em 90)`] : []),
      ].join('; ')
      mudarDados((d) =>
        aplicarDesenvolvimento(d, {
          pericias,
          sorte: sorte?.ganho ?? 0,
          sanidade,
          fase,
          texto: texto || 'Nenhuma perícia marcada',
          agora: new Date().toISOString(),
        }),
      )
      setResultado({ pericias, sorte, sanidade, noventa: nomes90 })
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não deu para rolar.')
    } finally {
      setRolando(false)
    }
  }
  return { fazer, rolando, erro, resultado, comSorte }
}

function JanelaDaFase({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const { dados } = useCoc()
  const { podeRolar } = useRolarNaFicha()
  const { fazer, rolando, erro, resultado, comSorte } = useFaseDeDesenvolvimento()
  const marcadas = periciasMarcadas(dados)
  const nada = !marcadas.length && !comSorte
  return (
    <Modal
      aberto={aberto}
      onFechar={() => !rolando && onFechar()}
      rotuloId="coc-fase-t"
      className="max-w-[520px]"
    >
      <AreaDeRolagem>
        <div className="flex flex-col gap-3.5 p-7 max-lg:p-5">
          <h2 id="coc-fase-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Fase de desenvolvimento
          </h2>
          {!resultado ? (
            <>
              <p className="m-0 text-muted-foreground">
                Cada perícia marcada rola 1D100: acima do valor (ou acima de 95), sobe 1D10. Quem
                chega a 90 ganha 2D6 de Sanidade. As marcas são apagadas.
                {comSorte && ' A Sorte faz a mesma verificação (até 99).'}
              </p>
              {marcadas.length ? (
                <ul className="coc-fase-lista">
                  {marcadas.map((p) => (
                    <li key={p.chave}>
                      <span>{nomeDaMarcada(dados, p)}</span>
                      <b className="num">{p.valor}</b>
                    </li>
                  ))}
                  {comSorte && (
                    <li>
                      <span>Sorte</span>
                      <b className="num">{dados.luck.current}</b>
                    </li>
                  )}
                </ul>
              ) : (
                <p className="m-0">
                  Nenhuma perícia marcada.
                  {comSorte ? ' Só a Sorte faz a verificação.' : ''}
                </p>
              )}
            </>
          ) : (
            <ul className="coc-fase-lista" role="status">
              {resultado.pericias.map((p) => (
                <li key={p.chave} className={p.ganho ? 'subiu' : undefined}>
                  <span>{nomeDaMarcada(dados, p)}</span>
                  <span className="coc-fase-dado num">{String(p.d100).padStart(2, '0')}</span>
                  <b className="num">
                    {p.ganho ? `${p.valor} → ${p.valor + p.ganho}` : `${p.valor}`}
                  </b>
                </li>
              ))}
              {resultado.sorte && (
                <li className={resultado.sorte.ganho ? 'subiu' : undefined}>
                  <span>Sorte</span>
                  <span className="coc-fase-dado num">
                    {String(resultado.sorte.d100).padStart(2, '0')}
                  </span>
                  <b className="num">
                    {resultado.sorte.ganho
                      ? `${resultado.sorte.antes} → ${Math.min(99, resultado.sorte.antes + resultado.sorte.ganho)}`
                      : resultado.sorte.antes}
                  </b>
                </li>
              )}
              {resultado.sanidade > 0 && (
                <li className="subiu">
                  <span>Sanidade ({resultado.noventa.join(', ')} em 90)</span>
                  <b className="num">+{resultado.sanidade}</b>
                </li>
              )}
            </ul>
          )}
          {erro && <p className="m-0 text-vinho">{erro}</p>}
          <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            {resultado ? (
              <Button type="button" onClick={onFechar}>
                FECHAR
              </Button>
            ) : (
              <>
                <Button type="button" onClick={onFechar} disabled={rolando}>
                  DEPOIS
                </Button>
                <Button
                  type="button"
                  disabled={rolando || nada || !podeRolar}
                  onClick={() => void fazer()}
                >
                  {rolando ? 'ROLANDO…' : 'ROLAR'}
                </Button>
              </>
            )}
          </div>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}

/** O registro: o que mudou em cada fase feita. */
function JanelaDoRegistro({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const { dados } = useCoc()
  return (
    <Modal aberto={aberto} onFechar={onFechar} rotuloId="coc-registro-t" className="max-w-[520px]">
      <AreaDeRolagem>
        <div className="flex flex-col gap-3.5 p-7 max-lg:p-5">
          <h2 id="coc-registro-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Fases de desenvolvimento
          </h2>
          <ul className="coc-registro">
            {dados.development.log.map((r) => (
              <li key={r.id}>
                <span className="fx-pq">
                  {r.at
                    ? new Date(r.at).toLocaleString('pt-BR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })
                    : ''}
                </span>
                <span>{r.text}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex justify-end">
            <Button type="button" onClick={onFechar}>
              FECHAR
            </Button>
          </div>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}

/**
 * No topo do card de perícias: o aviso da fase aberta pelo mestre (uma vez por fase, só o dono da
 * ficha) e o link do registro das fases feitas.
 */
export function AvisoDaFase() {
  const { dados, ficha } = useCoc()
  const editavel = useEdicao()
  const { fase } = useRegrasDoCoc(ficha.campaignId)
  const [janela, setJanela] = useState<'fase' | 'registro' | null>(null)
  if (ehCriatura(dados)) return null
  const pendente = editavel && !!fase && dados.development.phase !== fase
  const marcadas = periciasMarcadas(dados).length
  if (!pendente && !dados.development.log.length && janela == null) return null
  return (
    <>
      {pendente && (
        <div className="cn-aviso coc-fase-aviso" role="status" data-tour="coc-fase">
          <span>
            <GraduationCap aria-hidden="true" size={15} strokeWidth={1.8} />{' '}
            <b>O mestre abriu a fase de desenvolvimento.</b>{' '}
            {marcadas === 1 ? '1 perícia marcada.' : `${marcadas} perícias marcadas.`}
          </span>
          <span className="cn-aviso-bt">
            <button type="button" className="bj-link" onClick={() => setJanela('fase')}>
              Fazer a fase
            </button>
          </span>
        </div>
      )}
      {dados.development.log.length > 0 && (
        <button
          type="button"
          className="bj-link coc-fase-registro"
          onClick={() => setJanela('registro')}
        >
          Fases anteriores ({dados.development.log.length})
        </button>
      )}
      <JanelaDaFase aberto={janela === 'fase'} onFechar={() => setJanela(null)} />
      <JanelaDoRegistro aberto={janela === 'registro'} onFechar={() => setJanela(null)} />
    </>
  )
}
