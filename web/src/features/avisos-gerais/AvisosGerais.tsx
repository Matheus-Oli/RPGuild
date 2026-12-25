import { useId } from 'react'
import { useLocation } from 'react-router'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { useChamada } from '@/features/voz/estado'
import {
  useAvisosPendentes,
  useLerAviso,
  useRecarregarAvisosGerais,
  type AvisoGeral,
} from '@/lib/api/administracao'
import { useUsuario } from '@/lib/api/me'
import { useEventoDoSininho, useReconexaoDoSininho } from '@/lib/tempo-real/sininho'
import { ConteudoDoAviso } from './ConteudoDoAviso'

function AvisoNaTela({ aviso, aoFechar }: { aviso: AvisoGeral; aoFechar: () => void }) {
  const id = useId()
  return (
    <Modal aberto onFechar={aoFechar} rotuloId={id} className="max-w-[520px]">
      <AreaDeRolagem>
        <div className="flex flex-col gap-5 p-7 max-lg:p-5">
          <ConteudoDoAviso id={id} titulo={aviso.title} texto={aviso.text} />
          <Button type="button" data-autofoco className="self-end max-sm:w-full" onClick={aoFechar}>
            ENTENDI
          </Button>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}

/** Jogando ou na chamada, o aviso não tapa a tela: fica pequeno no canto. */
function AvisoNoCanto({ aviso, aoFechar }: { aviso: AvisoGeral; aoFechar: () => void }) {
  const id = useId()
  return (
    <section className="ag-canto" role="status" aria-labelledby={id}>
      <ConteudoDoAviso id={id} titulo={aviso.title} texto={aviso.text} pequeno />
      <Button type="button" size="linha" className="self-end" onClick={aoFechar}>
        ENTENDI
      </Button>
    </section>
  )
}

/** Os avisos gerais da administração, um de cada vez, para quem ainda não fechou. */
export function AvisosGerais() {
  const { status } = useUsuario()
  const logado = status === 'logado'
  const pendentes = useAvisosPendentes(logado)
  const recarregar = useRecarregarAvisosGerais()
  const ler = useLerAviso()
  const naChamada = useChamada((s) => s.status !== 'fora')
  const { pathname } = useLocation()
  useEventoDoSininho('AnnouncementsChanged', () => void recarregar())
  useReconexaoDoSininho(() => void recarregar())

  const aviso = logado ? pendentes.data?.[0] : undefined
  if (!aviso) return null
  const noCanto = naChamada || /^\/campanhas\/[^/]+\/sessao\/?$/.test(pathname)
  const Forma = noCanto ? AvisoNoCanto : AvisoNaTela
  return <Forma key={aviso.id} aviso={aviso} aoFechar={() => ler(aviso.id)} />
}
