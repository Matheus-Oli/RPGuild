import { useCallback, useState } from 'react'
import { gravarJson, lerJson } from '@/lib/armazenamento'
import type { IdDaSecao } from './secoes'

/** As seções com o selo "Novidade!" no menu. Tire daqui quando deixarem de ser novas. */
const NOVIDADES: IdDaSecao[] = ['chat', 'mapas-mentais', 'itens', 'musicas']

const CHAVE = 'rpguild-novidades-vistas'

/** O selo de cada seção fica até a pessoa abrir a seção pelo menu (guardado neste navegador). */
export function useNovidades() {
  const [vistas, setVistas] = useState<IdDaSecao[]>(() => lerJson(CHAVE, []))

  const marcarVista = useCallback((id: IdDaSecao) => {
    if (!NOVIDADES.includes(id)) return
    setVistas((v) => {
      if (v.includes(id)) return v
      const novas = [...v, id]
      gravarJson(CHAVE, novas)
      return novas
    })
  }, [])

  const ehNova = (id: IdDaSecao) => NOVIDADES.includes(id) && !vistas.includes(id)
  return { ehNova, marcarVista }
}
