import { EscolhaDaCorDosDados } from '@/components/comum/EscolhaDaCorDosDados'
import { SecaoDoPerfil } from './SecaoDoPerfil'

/** A cor dos dados 3D (a mesma escolha do botão de cor da bandeja). Fica só neste navegador. */
export function SecaoDosDados() {
  return (
    <SecaoDoPerfil
      id="dados"
      titulo="Cor dos dados"
      subtitulo="Vale para os dados que aparecem na sua tela. Só você vê, e a escolha fica neste navegador."
    >
      <EscolhaDaCorDosDados />
    </SecaoDoPerfil>
  )
}
