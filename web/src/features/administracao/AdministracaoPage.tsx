import { useSearchParams } from 'react-router'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { NaoEncontrada } from '@/features/em-construcao/NaoEncontrada'
import { AbasDoCard } from '@/features/fichas/componentes/campos'
import { Voltar } from '@/features/oficina/Voltar'
import { useUsuario } from '@/lib/api/me'
import { Denuncias } from './Denuncias'
import { Historico } from './Historico'

/** A Administração (`/administracao`). Para as outras contas é uma página que não existe; quem
 * barra de verdade é a API. */
export function AdministracaoPage() {
  const { usuario } = useUsuario()
  const [parametros, setParametros] = useSearchParams()
  const aba = parametros.get('aba') === 'historico' ? 'historico' : 'denuncias'

  if (!usuario?.isAdmin) return <NaoEncontrada />

  return (
    <Pagina className="flex flex-col gap-5">
      <div className="flex flex-col gap-4">
        <Voltar para="/perfil">Perfil</Voltar>
        <TituloDaPagina>Administração</TituloDaPagina>
        <div className="w-full max-w-[320px]">
          <AbasDoCard
            rotulo="O que ver na administração"
            opcoes={[
              { id: 'denuncias', rotulo: 'Denúncias' },
              { id: 'historico', rotulo: 'Histórico' },
            ]}
            valor={aba}
            aoMudar={(nova) =>
              setParametros(nova === 'denuncias' ? {} : { aba: nova }, { replace: true })
            }
          />
        </div>
      </div>
      {aba === 'denuncias' ? <Denuncias /> : <Historico />}
    </Pagina>
  )
}
