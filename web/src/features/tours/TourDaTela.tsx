import { useUsuario } from '@/lib/api/me'
import { BotaoDoTour } from './BotaoDoTour'
import type { Tour } from './tipos'
import { useTourDaTela } from './useTourDaTela'

interface TourDaTelaProps {
  tour: Tour
  /** A tela terminou de carregar (dados e layout). */
  pronto: boolean
  /** Chegou por um deep link com modal: o tour não abre sozinho nesta visita. */
  bloqueado?: boolean
}

/** Põe o tour numa tela: abre sozinho na primeira visita e mostra o botão "Tour" do canto. */
export function TourDaTela({ tour, pronto, bloqueado }: TourDaTelaProps) {
  const { logado } = useUsuario()
  const { abrir } = useTourDaTela(tour, { pronto, bloqueado })
  return logado && pronto ? <BotaoDoTour onClick={abrir} /> : null
}
