import { useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { DicaInfo } from '@/features/fichas/componentes/DicaInfo'
import { chaveDaCampanha, mudarOpcoesDeRegras, type OpcoesDeRegras } from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'

interface RegrasDaMesaProps {
  campanhaId: string
  opcoes: OpcoesDeRegras
}

const REGRAS = [
  {
    chave: 'allowRolledAbilities',
    rotulo: 'Permitir rolar os atributos (4d6)',
    dica: 'O jogador pode rolar 4 dados de 6 lados e descartar o menor, seis vezes, na criação do personagem. Desligado, só o arranjo padrão e a compra de pontos.',
  },
  {
    chave: 'allowRolledHp',
    rotulo: 'Permitir rolar o PV ao subir de nível',
    dica: 'O jogador pode rolar o dado de vida do nível em vez de usar o valor fixo. Desligado, o PV só pode ser o valor fixo.',
  },
  {
    chave: 'allowHiddenRolls',
    rotulo: 'Permitir rolagens escondidas dos jogadores',
    dica: 'O jogador pode esconder o resultado de uma rolagem da mesa e revelar depois. Você sempre vê. Desligado, as rolagens dos jogadores são sempre públicas.',
  },
] as const

/** REGRAS DA MESA (só o mestre): cada interruptor salva na hora; o que já foi rolado não muda. */
export function RegrasDaMesa({ campanhaId, opcoes }: RegrasDaMesaProps) {
  const queryClient = useQueryClient()
  const prefixo = useId()
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const alternar = async (chave: (typeof REGRAS)[number]['chave']) => {
    setSalvando(true)
    setErro(null)
    try {
      // `optionalRules` ainda não tem tela: volta como está.
      const atualizada = await mudarOpcoesDeRegras(campanhaId, {
        ...opcoes,
        [chave]: !opcoes[chave],
      })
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
        {REGRAS.map((r) => (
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
              onClick={() => void alternar(r.chave)}
            />
          </div>
        ))}
      </div>
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
    </div>
  )
}
