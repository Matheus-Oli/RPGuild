import { useSearchParams } from 'react-router'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { NaoEncontrada } from '@/features/em-construcao/NaoEncontrada'
import { AbasDoCard } from '@/features/fichas/componentes/campos'
import { Voltar } from '@/features/oficina/Voltar'
import { useUsuario } from '@/lib/api/me'
import { Avisos } from './Avisos'
import { Contas } from './Contas'
import { Denuncias } from './Denuncias'
import { Historico } from './Historico'
import { VisaoGeral } from './VisaoGeral'

const ABAS = [
  { id: 'visao', rotulo: 'Visão geral', Conteudo: VisaoGeral },
  { id: 'denuncias', rotulo: 'Denúncias', Conteudo: Denuncias },
  { id: 'contas', rotulo: 'Contas', Conteudo: Contas },
  { id: 'avisos', rotulo: 'Avisos', Conteudo: Avisos },
  { id: 'historico', rotulo: 'Histórico', Conteudo: Historico },
]

/** A Administração (`/administracao`). Para as outras contas é uma página que não existe; quem
 * barra de verdade é a API. */
export function AdministracaoPage() {
  const { usuario } = useUsuario()
  const [parametros, setParametros] = useSearchParams()
  // `?ver=` sozinho é das denúncias: é assim que os avisos do sininho chegam.
  const pedida = parametros.get('aba') ?? (parametros.has('ver') ? 'denuncias' : 'visao')
  const { id: aba, Conteudo } = ABAS.find((a) => a.id === pedida) ?? ABAS[0]!

  if (!usuario?.isAdmin) return <NaoEncontrada />

  return (
    <Pagina className="flex flex-col gap-5">
      <div className="flex flex-col gap-4">
        <Voltar para="/perfil">Perfil</Voltar>
        <TituloDaPagina>Administração</TituloDaPagina>
        <div className="ad-abas">
          <AbasDoCard
            rotulo="O que ver na administração"
            opcoes={ABAS}
            valor={aba}
            aoMudar={(nova) => setParametros({ aba: nova }, { replace: true })}
          />
        </div>
      </div>
      <Conteudo />
    </Pagina>
  )
}
