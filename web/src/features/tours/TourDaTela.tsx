import { useUsuario } from '@/lib/api/me'
import { avisarComDesfazer } from '@/lib/avisos'
import { BotaoDoTour } from './BotaoDoTour'
import { useBotaoDoTour } from './botaoVisivel'
import type { Tour } from './tipos'
import { useTourDaTela } from './useTourDaTela'

interface TourDaTelaProps {
  tour: Tour
  /** A tela terminou de carregar (dados e layout). */
  pronto: boolean
  /** Chegou por um deep link com modal: o tour não abre sozinho nesta visita. */
  bloqueado?: boolean
}

/** Põe o tour numa tela: abre sozinho na primeira visita e mostra o botão "Tour" do canto (se a pessoa não o fechou). */
export function TourDaTela({ tour, pronto, bloqueado }: TourDaTelaProps) {
  const { logado } = useUsuario()
  const { abrir } = useTourDaTela(tour, { pronto, bloqueado })
  const { visivel, alternar } = useBotaoDoTour()

  const fechar = () => {
    alternar()
    avisarComDesfazer('Para ver o tour de novo, ligue o botão em Perfil, Preferências.', alternar)
  }

  return logado && pronto && visivel ? <BotaoDoTour onAbrir={abrir} onFechar={fechar} /> : null
}
