import { useSearchParams } from 'react-router'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { AbasDoCard } from '@/features/fichas/componentes/campos'
import { useMinhaOficina, useSalvos } from '@/lib/api/oficina'
import { CriacoesSalvas } from './CriacoesSalvas'
import { Voltar } from './Voltar'
import { MinhasCriacoes } from './MinhasCriacoes'

/** A minha oficina (`/oficina`; `?aba=salvas` abre o que salvei dos outros). */
export function OficinaPage() {
  const [parametros, setParametros] = useSearchParams()
  const aba = parametros.get('aba') === 'salvas' ? 'salvas' : 'minhas'
  const minhas = useMinhaOficina()
  const salvas = useSalvos()
  const consulta = aba === 'minhas' ? minhas : salvas
  const n = salvas.data?.length

  return (
    <Pagina className="flex flex-col gap-5">
      <div className="flex flex-col gap-4">
        <Voltar para="/perfil">Perfil</Voltar>
        <div className="flex flex-col gap-1">
          <TituloDaPagina>Oficina</TituloDaPagina>
          <p className="m-0 text-muted-foreground">
            Crie para qualquer sistema, mostre para os outros e leve para as suas campanhas.
          </p>
        </div>
        <div className="w-full max-w-[420px]">
          <AbasDoCard
            rotulo="O que ver na oficina"
            opcoes={[
              { id: 'minhas', rotulo: 'Criadas por mim' },
              { id: 'salvas', rotulo: n ? `Salvas (${n})` : 'Salvas' },
            ]}
            valor={aba}
            aoMudar={(nova) =>
              setParametros(nova === 'salvas' ? { aba: 'salvas' } : {}, { replace: true })
            }
          />
        </div>
      </div>
      {consulta.isPending && <p className="m-0 text-muted-foreground">Carregando…</p>}
      {consulta.isError && !consulta.data && (
        <p className="m-0 text-muted-foreground">
          Não foi possível carregar a oficina.{' '}
          <button type="button" className="bj-link" onClick={() => void consulta.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {aba === 'minhas' && minhas.data && <MinhasCriacoes itens={minhas.data} />}
      {aba === 'salvas' && salvas.data && <CriacoesSalvas salvas={salvas.data} />}
    </Pagina>
  )
}
