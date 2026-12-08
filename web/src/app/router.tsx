import { createBrowserRouter } from 'react-router'
import { SiteLayout } from '@/components/layout/SiteLayout'
import { ExigeLogin } from '@/features/acesso/ExigeLogin'
import { AgendaSobDemanda } from '@/features/agenda/AgendaSobDemanda'
import { ConvitePage } from '@/features/campanhas/convite/ConvitePage'
import { CampanhasPage } from '@/features/campanhas/grade/CampanhasPage'
import { CampanhaPage } from '@/features/campanhas/pagina/CampanhaPage'
import { CadastroPage } from '@/features/contas/CadastroPage'
import { ConfirmarEmailPage } from '@/features/contas/ConfirmarEmailPage'
import { EscolherNickPage } from '@/features/contas/EscolherNickPage'
import { EsqueciSenhaPage } from '@/features/contas/EsqueciSenhaPage'
import { LoginPage } from '@/features/contas/LoginPage'
import { PerfilPage } from '@/features/contas/perfil/PerfilPage'
import { RedefinirSenhaPage } from '@/features/contas/RedefinirSenhaPage'
import { CreditosPage } from '@/features/creditos/CreditosPage'
import { DocumentoSobDemanda } from '@/features/documentos/DocumentoSobDemanda'
import { FichaSobDemanda } from '@/features/fichas/FichaSobDemanda'
import { InicioPage } from '@/features/inicio/InicioPage'
import { PrivacidadePage } from '@/features/legal/PrivacidadePage'
import { TermosPage } from '@/features/legal/TermosPage'
import { PerfilDeUsuarioPage } from '@/features/taberna/PerfilDeUsuarioPage'
import { TabernaPage } from '@/features/taberna/TabernaPage'
import { NaoEncontrada } from '@/features/em-construcao/NaoEncontrada'

const TEXTO_CAMPANHAS = 'As campanhas ficam guardadas na sua conta. Entre para ver as suas mesas.'

export const router = createBrowserRouter([
  {
    element: <SiteLayout />,
    children: [
      { path: '/', element: <InicioPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/cadastro', element: <CadastroPage /> },
      { path: '/entrar/google/nick', element: <EscolherNickPage /> },
      { path: '/esqueci-senha', element: <EsqueciSenhaPage /> },
      { path: '/redefinir-senha', element: <RedefinirSenhaPage /> },
      { path: '/confirmar-email', element: <ConfirmarEmailPage /> },
      { path: '/perfil', element: <PerfilPage /> },
      {
        path: '/perfil/:nick',
        element: (
          <ExigeLogin
            titulo="Perfil"
            texto="Os perfis ficam visíveis para quem tem conta. Entre para ver este perfil."
          >
            <PerfilDeUsuarioPage />
          </ExigeLogin>
        ),
      },
      { path: '/creditos', element: <CreditosPage /> },
      { path: '/privacidade', element: <PrivacidadePage /> },
      { path: '/termos', element: <TermosPage /> },
      {
        path: '/campanhas',
        element: (
          <ExigeLogin titulo="Campanhas" texto={TEXTO_CAMPANHAS}>
            <CampanhasPage />
          </ExigeLogin>
        ),
      },
      {
        path: '/campanhas/:id',
        element: (
          <ExigeLogin titulo="Campanha" texto={TEXTO_CAMPANHAS}>
            <CampanhaPage />
          </ExigeLogin>
        ),
      },
      {
        path: '/campanhas/:id/documentos/:documentoId',
        element: (
          <ExigeLogin titulo="Documento" texto={TEXTO_CAMPANHAS}>
            <DocumentoSobDemanda />
          </ExigeLogin>
        ),
      },
      {
        path: '/campanhas/:id/fichas/:fichaId',
        element: (
          <ExigeLogin titulo="Ficha" texto={TEXTO_CAMPANHAS}>
            <FichaSobDemanda />
          </ExigeLogin>
        ),
      },
      {
        path: '/convites/:id',
        element: <ConvitePage />,
      },
      {
        path: '/taberna',
        element: (
          <ExigeLogin
            titulo="Taberna"
            texto="Os seus amigos ficam guardados na sua conta. Entre para ver a sua Taberna."
          >
            <TabernaPage />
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
            <AgendaSobDemanda />
          </ExigeLogin>
        ),
      },
      { path: '*', element: <NaoEncontrada /> },
    ],
  },
])
