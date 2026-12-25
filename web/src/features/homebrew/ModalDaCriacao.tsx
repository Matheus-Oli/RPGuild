import { useId, useState, type FormEvent } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  NOME_MAXIMO_DA_CRIACAO,
  type Criacao,
  type CriacaoSalva,
  type TipoDeCriacao,
} from '@/lib/api/homebrew'
import {
  FORMULARIO_DA_ARMA,
  FORMULARIO_DA_MAGIA,
  FORMULARIO_DA_OCUPACAO,
  FORMULARIO_DA_PERICIA,
  FORMULARIO_DO_ITEM,
} from './formularios'
import { TEXTOS_DO_TIPO, type Erros, type Formulario } from './tipos'

interface Props {
  tipo: TipoDeCriacao
  /** Sem ela, é uma criação nova. */
  criacao?: Criacao
  /** As perícias criadas nesta campanha (as armas e as ocupações podem usá-las). */
  pericias: Criacao[]
  /** Se falhar, o erro aparece no modal. */
  aoSalvar: (c: CriacaoSalva) => Promise<void>
  onFechar: () => void
}

/** Criar ou editar uma criação do mestre. Monte só quando abrir. */
export function ModalDaCriacao(p: Props) {
  switch (p.tipo) {
    case 'weapon':
      return <ModalDoTipo {...p} formulario={FORMULARIO_DA_ARMA} />
    case 'spell':
      return <ModalDoTipo {...p} formulario={FORMULARIO_DA_MAGIA} />
    case 'skill':
      return <ModalDoTipo {...p} formulario={FORMULARIO_DA_PERICIA} />
    case 'item':
      return <ModalDoTipo {...p} formulario={FORMULARIO_DO_ITEM} />
    case 'occupation':
      return <ModalDoTipo {...p} formulario={FORMULARIO_DA_OCUPACAO} />
  }
}

function ModalDoTipo<F>({
  tipo,
  criacao,
  pericias,
  aoSalvar,
  onFechar,
  formulario,
}: Props & { formulario: Formulario<F> }) {
  const id = useId()
  const textos = TEXTOS_DO_TIPO[tipo]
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
      await aoSalvar({ name: nome.trim(), data: formulario.montar(f, pericias) })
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
            pericias={pericias}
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
