import { useId, useState } from 'react'
import { Link } from 'react-router'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import { levarParaACampanha } from '@/lib/api/oficina'
import { avisar } from '@/lib/avisos'
import { NADA_DA_OFICINA, totalDaOficina, useDaOficina } from './daOficina'
import { EscolherDaOficina } from './EscolherDaOficina'

/** O "DA OFICINA" do Homebrew: traz as minhas criações e as salvas para uma campanha que já existe. */
export function ModalDaOficina({
  campanhaId,
  sistema,
  aoLevar,
  onFechar,
}: {
  campanhaId: string
  sistema: string
  aoLevar: () => Promise<unknown>
  onFechar: () => void
}) {
  const id = useId()
  const opcoes = useDaOficina(sistema)
  const [escolhidas, setEscolhidas] = useState(NADA_DA_OFICINA)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const nada = opcoes && !opcoes.items.length && !opcoes.saves.length

  const fechar = () => {
    if (!enviando) onFechar()
  }

  const levar = async () => {
    setErro(null)
    setEnviando(true)
    try {
      const { added, skipped } = await levarParaACampanha(campanhaId, escolhidas)
      await aoLevar()
      avisar(
        [
          added === 1
            ? '1 criação veio da oficina, escondida.'
            : added > 1
              ? `${added} criações vieram da oficina, escondidas.`
              : '',
          skipped ? 'As que a campanha já tinha iguais ficaram de fora.' : '',
        ]
          .filter(Boolean)
          .join(' '),
      )
      onFechar()
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal aberto onFechar={fechar} rotuloId={`${id}-t`} className="max-w-[560px]">
      <AreaDeRolagem>
        <div className="flex flex-col gap-4 p-7 max-lg:p-5">
          <h2 id={`${id}-t`} className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Trazer da oficina
          </h2>
          {!opcoes ? (
            <p className="m-0 text-muted-foreground">Carregando…</p>
          ) : nada ? (
            <p className="m-0 text-muted-foreground">
              Você ainda não criou nem salvou nada deste sistema.{' '}
              <Link to="/oficina" className="font-semibold text-azul-escuro">
                Abrir a oficina
              </Link>
            </p>
          ) : (
            <>
              <p className="m-0 text-[15px] leading-5 text-muted-foreground">
                Vêm como cópias, escondidas dos jogadores até você liberar.
              </p>
              <EscolherDaOficina opcoes={opcoes} escolhidas={escolhidas} aoMudar={setEscolhidas} />
            </>
          )}
          {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
          <div className="mt-1 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" variant="perigo" onClick={fechar} disabled={enviando}>
              {nada ? 'FECHAR' : 'CANCELAR'}
            </Button>
            {!nada && (
              <Button
                type="button"
                onClick={() => void levar()}
                disabled={enviando || !totalDaOficina(escolhidas)}
              >
                {enviando
                  ? 'TRAZENDO…'
                  : `TRAZER${totalDaOficina(escolhidas) ? ` (${totalDaOficina(escolhidas)})` : ''}`}
              </Button>
            )}
          </div>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
