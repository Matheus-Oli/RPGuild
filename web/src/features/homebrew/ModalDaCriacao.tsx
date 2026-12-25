import { useId, useState, type FormEvent } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import { NOME_MAXIMO_DA_CRIACAO, type Criacao, type CriacaoSalva } from '@/lib/api/homebrew'
import type { Erros, TipoDoSistema } from './tipos'

interface Props {
  tipo: TipoDoSistema
  /** Sem ela, é uma criação nova. */
  criacao?: Criacao
  /** Todas as da campanha (umas podem usar as outras). */
  criacoes: Criacao[]
  /** Se falhar, o erro aparece no modal. */
  aoSalvar: (c: CriacaoSalva) => Promise<void>
  onFechar: () => void
}

/** Criar ou editar uma criação do mestre. Monte só quando abrir. */
export function ModalDaCriacao({ tipo, criacao, criacoes, aoSalvar, onFechar }: Props) {
  const { textos, formulario } = tipo
  const id = useId()
  const [nome, setNome] = useState(criacao?.name ?? '')
  const [f, setF] = useState(() => formulario.ler(criacao?.data ?? null))
  const [erros, setErros] = useState<Erros>({})
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const fechar = () => {
    if (!enviando) onFechar()
  }

  const salvar = async (e: FormEvent) => {
    e.preventDefault()
    const achados: Erros = {
      nome: nome.trim() ? undefined : 'Dê um nome.',
      ...formulario.validar(f),
    }
    setErros(achados)
    setErro(null)
    if (Object.values(achados).some(Boolean)) {
      setErro('Confira os campos marcados acima.')
      return
    }
    setEnviando(true)
    try {
      await aoSalvar({ name: nome.trim(), data: formulario.montar(f, criacoes) })
      onFechar()
    } catch (falha) {
      setErro(mensagemDoErro(falha))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal aberto onFechar={fechar} rotuloId={`${id}-t`} className="max-w-[620px]">
      <AreaDeRolagem>
        <form
          className="flex flex-col gap-4 p-7 max-lg:p-5"
          onSubmit={(e) => void salvar(e)}
          noValidate
        >
          <h2 id={`${id}-t`} className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            {criacao ? textos.editar : textos.novo}
          </h2>
          <Campo id={`${id}-nome`} rotulo="Nome" erro={erros.nome}>
            <Entrada
              id={`${id}-nome`}
              value={nome}
              maxLength={NOME_MAXIMO_DA_CRIACAO}
              invalido={!!erros.nome}
              placeholder={textos.exemplo}
              onChange={(e) => {
                setNome(e.target.value)
                setErros((x) => ({ ...x, nome: undefined }))
              }}
              data-autofoco
            />
          </Campo>
          <formulario.Campos
            id={id}
            f={f}
            erros={erros}
            criacoes={criacoes}
            mudar={(r) => {
              setF((x) => ({ ...x, ...r }))
              setErros((x) => ({
                ...x,
                ...Object.fromEntries(Object.keys(r).map((c) => [c, undefined])),
              }))
            }}
          />
          <p className="m-0 text-[15px] leading-5 text-muted-foreground">
            {criacao
              ? 'As fichas que já têm esta criação não mudam: elas guardam uma cópia.'
              : 'Nasce escondida. Libere para os jogadores quando quiser.'}
          </p>
          {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
          <div className="mt-1 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" variant="perigo" onClick={fechar} disabled={enviando}>
              CANCELAR
            </Button>
            <Button type="submit" disabled={enviando}>
              {enviando ? 'SALVANDO…' : criacao ? 'SALVAR' : 'CRIAR'}
            </Button>
          </div>
        </form>
      </AreaDeRolagem>
    </Modal>
  )
}
