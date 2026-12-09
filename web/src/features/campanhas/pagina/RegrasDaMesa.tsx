import { useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { DicaInfo } from '@/features/fichas/componentes/DicaInfo'
import {
  chaveDaCampanha,
  mudarOpcoesDeRegras,
  type Epoca,
  type OpcoesDeRegras,
} from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'

interface RegrasDaMesaProps {
  campanhaId: string
  /** O slug do sistema: cada um mostra só as regras que usa. */
  sistema: string
  opcoes: OpcoesDeRegras
}

/** Os interruptores; `sistemas` limita a quem usa (sem ele, vale para todos). */
const REGRAS = [
  {
    chave: 'allowRolledAbilities',
    sistemas: ['dnd2024'],
    rotulo: 'Permitir rolar os atributos (4d6)',
    dica: 'O jogador pode rolar 4 dados de 6 lados e descartar o menor, seis vezes, na criação do personagem. Desligado, só o arranjo padrão e a compra de pontos.',
  },
  {
    chave: 'allowRolledHp',
    sistemas: ['dnd2024'],
    rotulo: 'Permitir rolar o PV ao subir de nível',
    dica: 'O jogador pode rolar o dado de vida do nível em vez de usar o valor fixo. Desligado, o PV só pode ser o valor fixo.',
  },
  {
    chave: 'allowHiddenRolls',
    sistemas: null,
    rotulo: 'Permitir rolagens escondidas dos jogadores',
    dica: 'O jogador pode esconder o resultado de uma rolagem da mesa e revelar depois. Você sempre vê. Desligado, as rolagens dos jogadores são sempre públicas.',
  },
] as const

const EPOCAS: { id: Epoca; rotulo: string }[] = [
  { id: '1920s', rotulo: 'Anos 1920' },
  { id: 'modern', rotulo: 'Era moderna' },
]

/** REGRAS DA MESA (só o mestre): cada interruptor salva na hora; o que já foi rolado não muda. */
export function RegrasDaMesa({ campanhaId, sistema, opcoes }: RegrasDaMesaProps) {
  const queryClient = useQueryClient()
  const prefixo = useId()
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const salvar = async (mudanca: Partial<OpcoesDeRegras>) => {
    setSalvando(true)
    setErro(null)
    try {
      // `optionalRules` ainda não tem tela: volta como está.
      const atualizada = await mudarOpcoesDeRegras(campanhaId, { ...opcoes, ...mudanca })
      queryClient.setQueryData(chaveDaCampanha(campanhaId), atualizada)
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="cartao flex flex-col gap-1 p-6 max-lg:p-[18px]">
      <span className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">
        REGRAS DA MESA
      </span>
      <div>
        {sistema === 'coc' && (
          <div className="cf-regra">
            <span className="cf-regra-texto" id={`${prefixo}-era`}>
              Época do jogo
              <DicaInfo texto="Muda as perícias e o dinheiro das fichas. Nos anos 1920 não existem Usar Computadores nem Eletrônica; na era moderna, sim. O que já está nas fichas não se perde." />
            </span>
            <div role="group" aria-labelledby={`${prefixo}-era`} className="bj-chips">
              {EPOCAS.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  className="bj-chip"
                  aria-pressed={(opcoes.era ?? '1920s') === e.id}
                  disabled={salvando}
                  onClick={() => (opcoes.era ?? '1920s') !== e.id && void salvar({ era: e.id })}
                >
                  {e.rotulo}
                </button>
              ))}
            </div>
          </div>
        )}
        {REGRAS.filter(
          (r) => !r.sistemas || (r.sistemas as readonly string[]).includes(sistema),
        ).map((r) => (
          <div key={r.chave} className="cf-regra">
            <span className="cf-regra-texto" id={`${prefixo}-${r.chave}`}>
              {r.rotulo}
              <DicaInfo texto={r.dica} />
            </span>
            <button
              type="button"
              role="switch"
              className="cf-chave"
              aria-checked={opcoes[r.chave]}
              aria-labelledby={`${prefixo}-${r.chave}`}
              disabled={salvando}
              onClick={() => void salvar({ [r.chave]: !opcoes[r.chave] })}
            />
          </div>
        ))}
      </div>
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
    </div>
  )
}
