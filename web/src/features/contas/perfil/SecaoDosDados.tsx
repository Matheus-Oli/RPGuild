import { EscolhaDaCorDaBandeja } from '@/components/comum/EscolhaDaCorDaBandeja'
import { EscolhaDaCorDosDados } from '@/components/comum/EscolhaDaCorDosDados'
import { SecaoDoPerfil } from './SecaoDoPerfil'

/** A cor dos dados 3D e a cor da bandeja (as mesmas escolhas do botão de cor da bandeja). Ficam na conta. */
export function SecaoDosDados() {
  return (
    <SecaoDoPerfil
      id="dados"
      titulo="Dados e bandeja"
      subtitulo="A cor dos seus dados vale para quem estiver na mesa com você. A cor da bandeja só você vê. As duas ficam na sua conta."
    >
      <div className="flex flex-col gap-5">
        <EscolhaDaCorDosDados />
        <EscolhaDaCorDaBandeja />
      </div>
    </SecaoDoPerfil>
  )
}
