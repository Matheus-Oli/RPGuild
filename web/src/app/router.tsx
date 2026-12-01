import { createBrowserRouter } from 'react-router'
import { SiteLayout } from '@/components/layout/SiteLayout'
import { ExigeLogin } from '@/features/acesso/ExigeLogin'
import { PerfilPage } from '@/features/acesso/PerfilPage'
import { EmConstrucao } from '@/features/em-construcao/EmConstrucao'
import { InicioPage } from '@/features/inicio/InicioPage'
import { NaoEncontrada } from '@/features/em-construcao/NaoEncontrada'

const TEXTO_CAMPANHAS = 'As campanhas ficam guardadas na sua conta. Entre para ver as suas mesas.'

export const router = createBrowserRouter([
  {
    element: <SiteLayout />,
    children: [
      { path: '/', element: <InicioPage /> },
      { path: '/login', element: <EmConstrucao titulo="Entrar" modulo="Contas" /> },
      { path: '/cadastro', element: <EmConstrucao titulo="Criar conta" modulo="Contas" /> },
      {
        path: '/esqueci-senha',
        element: <EmConstrucao titulo="Esqueci minha senha" modulo="Contas" />,
      },
      {
        path: '/redefinir-senha',
        element: <EmConstrucao titulo="Redefinir senha" modulo="Contas" />,
      },
      { path: '/perfil', element: <PerfilPage /> },
      {
        path: '/campanhas',
        element: (
          <ExigeLogin titulo="Campanhas" texto={TEXTO_CAMPANHAS}>
            <EmConstrucao titulo="Campanhas" modulo="Campanhas" />
          </ExigeLogin>
        ),
      },
      {
        path: '/campanhas/:id',
        element: (
          <ExigeLogin titulo="Campanha" texto={TEXTO_CAMPANHAS}>
            <EmConstrucao titulo="Campanha" modulo="Campanhas" />
          </ExigeLogin>
        ),
      },
      {
        path: '/convites/:id',
        element: <EmConstrucao titulo="Convite" modulo="Campanhas" />,
      },
      {
        path: '/taberna',
        element: (
          <ExigeLogin
            titulo="Taberna"
            texto="Os seus amigos ficam guardados na sua conta. Entre para ver a sua Taberna."
          >
            <EmConstrucao titulo="Taberna" modulo="Taberna" />
          </ExigeLogin>
        ),
      },
      {
        path: '/agenda',
        element: (
          <ExigeLogin
            titulo="Agenda"
            texto="As sessões ficam guardadas na sua conta. Entre para ver a sua agenda."
          >
            <EmConstrucao titulo="Agenda" modulo="Sessões" />
          </ExigeLogin>
        ),
      },
      { path: '*', element: <NaoEncontrada /> },
    ],
  },
])
