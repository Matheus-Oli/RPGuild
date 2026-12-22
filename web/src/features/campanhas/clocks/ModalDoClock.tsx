import { useQueryClient } from '@tanstack/react-query'
import { useId, useState, type FormEvent } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import {
  chaveDosClocks,
  criarClock,
  editarClock,
  SECOES_MAXIMAS,
  SECOES_MINIMAS,
  type Clock,
  type TipoDoClock,
} from '@/lib/api/clocks'
import { mensagemDoErro } from '@/lib/api/formulario'
import { NOME_DO_TIPO } from './textos'

const NOME_MAXIMO = 80

const OPCOES_DE_SECOES = Array.from({ length: SECOES_MAXIMAS - SECOES_MINIMAS + 1 }, (_, i) => {
  const n = String(SECOES_MINIMAS + i)
  return { valor: n, rotulo: n }
})

const OPCOES_DE_TIPO = (Object.keys(NOME_DO_TIPO) as TipoDoClock[]).map((t) => ({
  valor: t,
  rotulo: NOME_DO_TIPO[t],
}))

/**
 * Criar ou editar um Clock (só o mestre). Montado só quando abre: cada abertura começa com o Clock
 * editado (ou com um novo de 6 seções, Progresso e visível).
 */
export function ModalDoClock({
  campanhaId,
  clock,
  onFechar,
}: {
  campanhaId: string
  /** Null: criando. */
  clock: Clock | null
  onFechar: () => void
}) {
  const queryClient = useQueryClient()
  const id = useId()
  const [nome, setNome] = useState(clock?.name ?? '')
  const [tipo, setTipo] = useState<TipoDoClock>(clock?.type ?? 'progress')
  const [secoes, setSecoes] = useState(clock?.sections ?? 6)
  const [visivel, setVisivel] = useState(clock?.visibleToPlayers ?? true)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [erroDoNome, setErroDoNome] = useState<string | undefined>()

  const salvar = async (e: FormEvent) => {
    e.preventDefault()
    if (!nome.trim()) {
      setErroDoNome('Dê um nome ao relógio.')
      return
    }
    setErro(null)
    setEnviando(true)
    try {
      const corpo = { name: nome.trim(), type: tipo, sections: secoes, visibleToPlayers: visivel }
      if (clock) await editarClock(campanhaId, clock.id, corpo)
      else await criarClock(campanhaId, corpo)
      await queryClient.invalidateQueries({ queryKey: chaveDosClocks(campanhaId) })
      onFechar()
    } catch (falha) {
      setErro(mensagemDoErro(falha))
    } finally {
      setEnviando(false)
    }
  }

  const fechar = () => {
    if (!enviando) onFechar()
  }
  const perdeSecoes = clock && secoes < clock.filled

  return (
    <Modal aberto onFechar={fechar} rotuloId={`${id}-t`} className="max-w-[520px]">
      <AreaDeRolagem>
        <form
          className="flex flex-col gap-4 p-7 max-lg:p-5"
          onSubmit={(e) => void salvar(e)}
          noValidate
        >
          <h2 id={`${id}-t`} className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            {clock ? 'Editar relógio' : 'Novo relógio'}
          </h2>
          <Campo id={`${id}-nome`} rotulo="Nome" erro={erroDoNome}>
            <Entrada
              id={`${id}-nome`}
              value={nome}
              maxLength={NOME_MAXIMO}
              invalido={!!erroDoNome}
              placeholder="Ex.: Alarme do castelo"
              onChange={(e) => {
                setNome(e.target.value)
                setErroDoNome(undefined)
              }}
              data-autofoco
            />
          </Campo>
          <div className="flex flex-col gap-1.5">
            <span className="font-semibold">Tipo</span>
            <Escolha
              rotulo="Tipo do relógio"
              opcoes={OPCOES_DE_TIPO}
              valor={tipo}
              formato="botoes"
              aoMudar={(v) => setTipo(v as TipoDoClock)}
            />
            <span className="text-[15px] leading-5 text-muted-foreground">
              Progresso avança com os sucessos; Ameaça, com as falhas. Só sugere a conta da ajuda de
              avanço: na hora de aplicar, você escolhe.
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="font-semibold">Seções</span>
            <Escolha
              rotulo="Seções do relógio"
              opcoes={OPCOES_DE_SECOES}
              valor={String(secoes)}
              formato="botoes"
              compacta
              aoMudar={(v) => setSecoes(Number(v))}
            />
            {perdeSecoes && (
              <span className="text-[15px] leading-5 text-vinho">
                O relógio tem {clock.filled} preenchidas: elas param em {secoes}.
              </span>
            )}
          </div>
          <div className="cf-regra">
            <span className="cf-regra-texto" id={`${id}-vis`}>
              Visível para os jogadores
            </span>
            <button
              type="button"
              role="switch"
              className="cf-chave"
              aria-checked={visivel}
              aria-labelledby={`${id}-vis`}
              onClick={() => setVisivel((v) => !v)}
            />
          </div>
          {!visivel && (
            <span className="-mt-2 text-[15px] leading-5 text-muted-foreground">
              Escondido: só você vê este relógio.
            </span>
          )}
          {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
          <div className="mt-1 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" variant="perigo" onClick={fechar} disabled={enviando}>
              CANCELAR
            </Button>
            <Button type="submit" disabled={enviando}>
              {enviando ? 'SALVANDO…' : clock ? 'SALVAR' : 'CRIAR RELÓGIO'}
            </Button>
          </div>
        </form>
      </AreaDeRolagem>
    </Modal>
  )
}
