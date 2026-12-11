import { HeartHandshake } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Entrada } from '@/components/comum/Campos'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { formulaValida } from '@/features/rolagens/formula'
import { NOME_DO_NIVEL, nivelDaRolagem, nivelDeSucesso, sucesso } from '@/features/rolagens/niveis'
import { cn } from '@/lib/utils'
import { useEdicao } from '../../../componentes/edicao'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import type { TesteDaFicha } from '../../tipos'
import {
  ganharSanidade,
  perderSanidadeEntreSessoes,
  sanidadeAtual,
  sanidadeMaxima,
} from '../regras'
import { testeDeSanidade } from '../testes'
import { CAMPO_DOS_ANTECEDENTES } from '../textos'
import { useCoc } from '../useCoc'

const rolagem = (key: string, label: string, formula: string): TesteDaFicha => ({
  categoria: 'other',
  key,
  label,
  formula,
  usaD20: false,
})

type Forma = 'recompensa' | 'autoajuda' | 'psicoterapia' | 'tratamento'

const FORMAS: { id: Forma; rotulo: string; dica: string }[] = [
  {
    id: 'recompensa',
    rotulo: 'Recompensa',
    dica: 'O mestre dá uma rolagem de Sanidade no fim de um cenário ou capítulo (ex.: 1D6), igual para todos.',
  },
  {
    id: 'autoajuda',
    rotulo: 'Autoajuda',
    dica: 'Passar um tempo com algo dos antecedentes. Teste de SAN: passou, +1D6; falhou, −1 e o antecedente muda. Com a conexão-chave, um dado de bônus e, passando, a insanidade indefinida acaba (falhando, ela se perde).',
  },
  {
    id: 'psicoterapia',
    rotulo: 'Psicoterapia',
    dica: 'Um mês de terapia: 1D100 contra a Psicanálise do analista. Passou, +1D3; desastre, −1D6 e a terapia com esse analista acaba.',
  },
  {
    id: 'tratamento',
    rotulo: 'Tratar a insanidade',
    dica: 'Um mês de tratamento da insanidade indefinida. Em casa: 01–95 dá +1D3 e um teste de SAN (passou, curado); 96–100, −1D6. Internado: até o valor da instituição (50 na média) dá +1D3 e o teste de SAN; até 95, nada; 96–100, −1D6.',
  },
]

/**
 * Recuperar Sanidade entre sessões (livro, p. 164–169): recompensa do mestre, autoajuda (com ou sem
 * a conexão-chave), psicoterapia e o tratamento da insanidade indefinida. Tudo rola pela ficha
 * (servidor) e a Sanidade nunca passa da máxima.
 */
function JanelaDeRecuperar({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const { dados, mudarDados } = useCoc()
  const { rolar, podeRolar } = useRolarNaFicha()
  const [forma, setForma] = useState<Forma>('recompensa')
  const [formula, setFormula] = useState('1d6')
  const [conexao, setConexao] = useState(false)
  const [analista, setAnalista] = useState('50')
  const [internado, setInternado] = useState(false)
  const [instituicao, setInstituicao] = useState('50')
  const [rolando, setRolando] = useState(false)
  const [resultado, setResultado] = useState<string | null>(null)
  const chave = dados.backstory.keyConnection
  const indefinida = dados.status.indefiniteInsanity
  const numero = (t: string) => Math.min(99, Math.max(1, Number.parseInt(t, 10) || 0))

  const total = async (key: string, label: string, f: string) => {
    const r = await rolar(rolagem(key, label, f))
    if (r?.total == null) throw new Error('A rolagem não saiu.')
    return r.total
  }
  const testeDeSan = async (bonus: boolean) => {
    const r = await rolar({ ...testeDeSanidade(dados), ...(bonus ? { extrasDoTeste: 1 } : {}) })
    const nivel = r ? nivelDaRolagem(r) : null
    if (!r || !nivel) throw new Error('O teste de Sanidade não saiu.')
    return { nivel, rolado: r.total ?? 0 }
  }

  const fazer = async () => {
    setRolando(true)
    setResultado(null)
    try {
      if (forma === 'recompensa') {
        const pontos = await total('sanityReward', 'Recompensa de Sanidade', formula.trim())
        mudarDados((d) => ganharSanidade(d, pontos))
        setResultado(`Recompensa: +${pontos} de Sanidade.`)
      } else if (forma === 'autoajuda') {
        const usar = conexao && !!chave
        const { nivel, rolado } = await testeDeSan(usar)
        if (sucesso(nivel)) {
          const pontos = await total('selfHelp', 'Autoajuda: Sanidade recuperada', '1d6')
          mudarDados((d) => ({
            ...ganharSanidade(d, pontos),
            ...(usar ? { status: { indefiniteInsanity: false } } : {}),
          }))
          setResultado(
            `${NOME_DO_NIVEL[nivel]}: +${pontos} de Sanidade.${usar && indefinida ? ' A insanidade indefinida acabou.' : ''}${rolado === 1 ? ' Crítico: dá para escolher uma nova conexão-chave.' : ''}`,
          )
        } else {
          mudarDados((d) => ({
            ...perderSanidadeEntreSessoes(d, 1),
            ...(usar ? { backstory: { keyConnection: null } } : {}),
          }))
          setResultado(
            `${NOME_DO_NIVEL[nivel]}: −1 de Sanidade. Reescreva esse antecedente com o mestre${usar ? '; a conexão-chave se perdeu' : ''}.`,
          )
        }
      } else if (forma === 'psicoterapia') {
        const valor = numero(analista)
        const rolado = await total('psychotherapy', `Psicoterapia (Psicanálise ${valor})`, '1d100')
        const nivel = nivelDeSucesso(rolado, valor)
        if (nivel === 'fumble') {
          const pontos = await total('psychotherapy', 'Psicoterapia: Sanidade perdida', '1d6')
          mudarDados((d) => perderSanidadeEntreSessoes(d, pontos))
          setResultado(`Desastre: −${pontos} de Sanidade, e a terapia com esse analista acaba.`)
        } else if (sucesso(nivel)) {
          const pontos = await total('psychotherapy', 'Psicoterapia: Sanidade recuperada', '1d3')
          mudarDados((d) => ganharSanidade(d, pontos))
          setResultado(`${rolado} contra ${valor}: +${pontos} de Sanidade.`)
        } else setResultado(`${rolado} contra ${valor}: sem progresso este mês.`)
      } else {
        const limite = internado ? Math.min(95, Math.max(5, numero(instituicao))) : 95
        const rolado = await total(
          'treatment',
          internado ? `Tratamento internado (até ${limite})` : 'Tratamento em casa (01–95)',
          '1d100',
        )
        if (rolado >= 96) {
          const pontos = await total('treatment', 'Tratamento: Sanidade perdida', '1d6')
          mudarDados((d) => perderSanidadeEntreSessoes(d, pontos))
          setResultado(
            `${rolado}: rejeitou o tratamento. −${pontos} de Sanidade e nenhum progresso no próximo mês.`,
          )
        } else if (rolado > limite) {
          setResultado(`${rolado}: nenhum progresso este mês.`)
        } else {
          const pontos = await total('treatment', 'Tratamento: Sanidade recuperada', '1d3')
          mudarDados((d) => ganharSanidade(d, pontos))
          const { nivel } = await testeDeSan(false)
          if (sucesso(nivel)) mudarDados({ status: { indefiniteInsanity: false } })
          setResultado(
            `${rolado}: +${pontos} de Sanidade. Teste de SAN: ${NOME_DO_NIVEL[nivel]}${sucesso(nivel) ? ', curado da insanidade indefinida.' : '; tente de novo no mês que vem.'}`,
          )
        }
      }
    } catch (e) {
      setResultado(e instanceof Error ? e.message : 'Não deu para rolar.')
    } finally {
      setRolando(false)
    }
  }

  const valido =
    forma !== 'recompensa' || /^\d+$/.test(formula.trim()) || formulaValida(formula.trim())
  const desabilitado = rolando || !podeRolar || !valido || (forma === 'tratamento' && !indefinida)
  const info = FORMAS.find((f) => f.id === forma)!

  let campos: ReactNode
  if (forma === 'recompensa')
    campos = (
      <label className="flex flex-col gap-1.5">
        <span className="text-muted-foreground">Rolagem dada pelo mestre</span>
        <Entrada
          className="num"
          value={formula}
          maxLength={30}
          invalido={!valido}
          onChange={(e) => setFormula(e.target.value)}
        />
      </label>
    )
  else if (forma === 'autoajuda')
    campos = chave ? (
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={conexao} onChange={(e) => setConexao(e.target.checked)} />
        Usar a conexão-chave ({CAMPO_DOS_ANTECEDENTES[chave]}): um dado de bônus
      </label>
    ) : (
      <p className="fx-pq m-0">Sem conexão-chave marcada nos antecedentes.</p>
    )
  else if (forma === 'psicoterapia')
    campos = (
      <label className="flex flex-col gap-1.5">
        <span className="text-muted-foreground">Psicanálise do analista</span>
        <Entrada
          className="num"
          inputMode="numeric"
          maxLength={2}
          value={analista}
          onChange={(e) => setAnalista(e.target.value.replace(/\D/g, ''))}
        />
      </label>
    )
  else
    campos = indefinida ? (
      <>
        <div className="bj-chips" role="group" aria-label="Onde">
          <button
            type="button"
            className="bj-chip"
            aria-pressed={!internado}
            onClick={() => setInternado(false)}
          >
            Em casa
          </button>
          <button
            type="button"
            className="bj-chip"
            aria-pressed={internado}
            onClick={() => setInternado(true)}
          >
            Internado
          </button>
        </div>
        {internado && (
          <label className="flex flex-col gap-1.5">
            <span className="text-muted-foreground">Valor da instituição (5 a 95)</span>
            <Entrada
              className="num"
              inputMode="numeric"
              maxLength={2}
              value={instituicao}
              onChange={(e) => setInstituicao(e.target.value.replace(/\D/g, ''))}
            />
          </label>
        )}
      </>
    ) : (
      <p className="fx-pq m-0">Só quem está com insanidade indefinida faz o tratamento.</p>
    )

  return (
    <Modal
      aberto={aberto}
      onFechar={() => !rolando && onFechar()}
      rotuloId="coc-recuperar-t"
      className="max-w-[520px]"
    >
      <AreaDeRolagem>
        <div className="flex flex-col gap-3.5 p-7 max-lg:p-5">
          <h2 id="coc-recuperar-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Recuperar Sanidade
          </h2>
          <p className="m-0 text-muted-foreground">
            Entre sessões. Sanidade agora: <b className="num">{sanidadeAtual(dados)}</b> de{' '}
            <b className="num">{sanidadeMaxima(dados)}</b> (nunca passa da máxima).
          </p>
          <div className="bj-chips" role="group" aria-label="Como recuperar">
            {FORMAS.map((f) => (
              <button
                key={f.id}
                type="button"
                className="bj-chip"
                aria-pressed={forma === f.id}
                onClick={() => {
                  setForma(f.id)
                  setResultado(null)
                }}
              >
                {f.rotulo}
              </button>
            ))}
          </div>
          <p className="fx-pq m-0">{info.dica}</p>
          {campos}
          {resultado && (
            <p className={cn('m-0')} role="status">
              {resultado}
            </p>
          )}
          <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" onClick={onFechar} disabled={rolando}>
              FECHAR
            </Button>
            <Button type="button" disabled={desabilitado} onClick={() => void fazer()}>
              {rolando ? 'ROLANDO…' : 'ROLAR'}
            </Button>
          </div>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}

/** O link do card de Sanidade que abre a janela de recuperar (só o dono da ficha). */
export function RecuperarSanidade() {
  const [aberto, setAberto] = useState(false)
  if (!useEdicao()) return null
  return (
    <>
      <button type="button" className="bj-link coc-recuperar" onClick={() => setAberto(true)}>
        <HeartHandshake aria-hidden="true" size={14} strokeWidth={1.8} /> Recuperar entre sessões
      </button>
      <JanelaDeRecuperar aberto={aberto} onFechar={() => setAberto(false)} />
    </>
  )
}
