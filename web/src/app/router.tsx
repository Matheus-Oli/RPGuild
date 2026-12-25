import { lazy } from 'react'
import { createBrowserRouter } from 'react-router'
import { SiteLayout } from '@/components/layout/SiteLayout'
import { ExigeLogin } from '@/features/acesso/ExigeLogin'
import { InicioPage } from '@/features/inicio/InicioPage'
import { NaoEncontrada } from '@/features/em-construcao/NaoEncontrada'

// Só a Início vem no pacote principal; as outras telas são baixadas ao abrir (code splitting).
const AgendaSobDemanda = lazy(() =>
  import('@/features/agenda/AgendaSobDemanda').then((m) => ({ default: m.AgendaSobDemanda })),
)
const ConvitePage = lazy(() =>
  import('@/features/campanhas/convite/ConvitePage').then((m) => ({ default: m.ConvitePage })),
)
const LinkDeConvitePage = lazy(() =>
  import('@/features/links-de-convite/LinkDeConvitePage').then((m) => ({
    default: m.LinkDeConvitePage,
  })),
)
const CampanhasPage = lazy(() =>
  import('@/features/campanhas/grade/CampanhasPage').then((m) => ({ default: m.CampanhasPage })),
)
const CampanhaPage = lazy(() =>
  import('@/features/campanhas/pagina/CampanhaPage').then((m) => ({ default: m.CampanhaPage })),
)
const ModoSessaoPage = lazy(() =>
  import('@/features/campanhas/sessao/ModoSessaoPage').then((m) => ({ default: m.ModoSessaoPage })),
)
const CadastroPage = lazy(() =>
  import('@/features/contas/CadastroPage').then((m) => ({ default: m.CadastroPage })),
)
const ConfirmarEmailPage = lazy(() =>
  import('@/features/contas/ConfirmarEmailPage').then((m) => ({ default: m.ConfirmarEmailPage })),
)
const EscolherNickPage = lazy(() =>
  import('@/features/contas/EscolherNickPage').then((m) => ({ default: m.EscolherNickPage })),
)
const EsqueciSenhaPage = lazy(() =>
  import('@/features/contas/EsqueciSenhaPage').then((m) => ({ default: m.EsqueciSenhaPage })),
)
const LoginPage = lazy(() =>
  import('@/features/contas/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const PerfilPage = lazy(() =>
  import('@/features/contas/perfil/PerfilPage').then((m) => ({ default: m.PerfilPage })),
)
const RedefinirSenhaPage = lazy(() =>
  import('@/features/contas/RedefinirSenhaPage').then((m) => ({ default: m.RedefinirSenhaPage })),
)
const CreditosPage = lazy(() =>
  import('@/features/creditos/CreditosPage').then((m) => ({ default: m.CreditosPage })),
)
const DocumentoSobDemanda = lazy(() =>
  import('@/features/documentos/DocumentoSobDemanda').then((m) => ({
    default: m.DocumentoSobDemanda,
  })),
)
const MapaMentalSobDemanda = lazy(() =>
  import('@/features/mapa-mental/MapaMentalSobDemanda').then((m) => ({
    default: m.MapaMentalSobDemanda,
  })),
)
const MensagensPage = lazy(() =>
  import('@/features/mensagens/MensagensPage').then((m) => ({ default: m.MensagensPage })),
)
const FichaSobDemanda = lazy(() =>
  import('@/features/fichas/FichaSobDemanda').then((m) => ({ default: m.FichaSobDemanda })),
)
const OficinaPage = lazy(() =>
  import('@/features/oficina/OficinaPage').then((m) => ({ default: m.OficinaPage })),
)
const OficinaDePage = lazy(() =>
  import('@/features/oficina/OficinaDePage').then((m) => ({ default: m.OficinaDePage })),
)
const ItemDoLinkPage = lazy(() =>
  import('@/features/oficina/ItemDoLinkPage').then((m) => ({ default: m.ItemDoLinkPage })),
)
const DecisaoPage = lazy(() =>
  import('@/features/moderacao/DecisaoPage').then((m) => ({ default: m.DecisaoPage })),
)
const AdministracaoPage = lazy(() =>
  import('@/features/administracao/AdministracaoPage').then((m) => ({
    default: m.AdministracaoPage,
  })),
)
const AvisoPage = lazy(() =>
  import('@/features/avisos-gerais/AvisoPage').then((m) => ({ default: m.AvisoPage })),
)
const DespedidaPage = lazy(() =>
  import('@/features/campanhas/canceladas/DespedidaPage').then((m) => ({
    default: m.DespedidaPage,
  })),
)
const PrivacidadePage = lazy(() =>
  import('@/features/legal/PrivacidadePage').then((m) => ({ default: m.PrivacidadePage })),
)
const TermosPage = lazy(() =>
  import('@/features/legal/TermosPage').then((m) => ({ default: m.TermosPage })),
)
const PerfilDeUsuarioPage = lazy(() =>
  import('@/features/taberna/PerfilDeUsuarioPage').then((m) => ({
    default: m.PerfilDeUsuarioPage,
  })),
)
const TabernaPage = lazy(() =>
  import('@/features/taberna/TabernaPage').then((m) => ({ default: m.TabernaPage })),
)

const TEXTO_CAMPANHAS = 'As campanhas ficam guardadas na sua conta. Entre para ver as suas mesas.'
const TEXTO_OFICINA = 'As criações ficam guardadas na sua conta. Entre para ver a oficina.'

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
      {
        path: '/perfil/:nick/oficina',
        element: (
          <ExigeLogin titulo="Oficina" texto={TEXTO_OFICINA}>
            <OficinaDePage />
          </ExigeLogin>
        ),
      },
      {
        path: '/oficina',
        element: (
          <ExigeLogin titulo="Oficina" texto={TEXTO_OFICINA}>
            <OficinaPage />
          </ExigeLogin>
        ),
      },
      { path: '/oficina/item/:codigo', element: <ItemDoLinkPage /> },
      {
        path: '/moderacao/:id',
        element: (
          <ExigeLogin
            titulo="Decisão sobre a sua criação"
            texto="Entre com a conta que publicou a criação para ver a decisão e responder."
          >
            <DecisaoPage />
          </ExigeLogin>
        ),
      },
      {
        path: '/administracao',
        element: (
          <ExigeLogin titulo="Administração" texto="Entre com a sua conta para continuar.">
            <AdministracaoPage />
          </ExigeLogin>
        ),
      },
      {
        path: '/avisos/:id',
        element: (
          <ExigeLogin titulo="Aviso" texto="Entre com a sua conta para ler este aviso.">
            <AvisoPage />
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
        path: '/campanhas/canceladas/:id',
        element: (
          <ExigeLogin titulo="Campanha cancelada" texto={TEXTO_CAMPANHAS}>
            <DespedidaPage />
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
        path: '/campanhas/:id/sessao',
        element: (
          <ExigeLogin titulo="Modo sessão" texto={TEXTO_CAMPANHAS}>
            <ModoSessaoPage />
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
        path: '/campanhas/:id/mapas-mentais/:mapaId',
        element: (
          <ExigeLogin titulo="Mapa mental" texto={TEXTO_CAMPANHAS}>
            <MapaMentalSobDemanda />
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
      { path: '/convite/:codigo', element: <LinkDeConvitePage /> },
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
      // `novo-grupo` ou o id da conversa; com `/grupo`, a administração do grupo.
      {
        path: '/mensagens/:id?/:painel?',
        element: (
          <ExigeLogin
            titulo="Mensagens"
            texto="As suas conversas ficam guardadas na sua conta. Entre para falar com os seus amigos."
          >
            <MensagensPage />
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
