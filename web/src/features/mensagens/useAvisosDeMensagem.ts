import { useState } from 'react'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'
import { desligarAvisos, ligarAvisos, useAvisosNoAparelho } from '@/lib/avisosNoAparelho'

export const NO_IPHONE =
  'No iPhone, toque em Compartilhar e em "Adicionar à Tela de Início". Depois abra o RPGuild por lá e ligue os avisos.'

/** Os avisos de mensagem nova neste aparelho: como estão e como ligar ou desligar. */
export function useAvisosDeMensagem(meuId: string) {
  const estado = useAvisosNoAparelho((s) => s.estado)
  const [mudando, setMudando] = useState(false)

  const alternar = async () => {
    if (estado === 'instalar') return avisar(NO_IPHONE)
    if (estado === 'bloqueado') {
      return avisar('Os avisos do RPGuild estão bloqueados nas configurações do navegador.', 'erro')
    }
    setMudando(true)
    try {
      if (estado === 'ligado') {
        await desligarAvisos()
        avisar('Avisos desligados neste aparelho.')
      } else if (await ligarAvisos(meuId)) {
        avisar('Pronto! Este aparelho avisa quando chegar mensagem.')
      }
    } catch (erro) {
      // DOMException: o navegador recusou (ex.: o Brave vem com o serviço de push desligado).
      const recusou = erro instanceof DOMException
      avisar(
        recusou ? 'O navegador não deixou ligar os avisos neste aparelho.' : mensagemDoErro(erro),
        'erro',
      )
    } finally {
      setMudando(false)
    }
  }

  return { estado, mudando, alternar: () => void alternar() }
}
