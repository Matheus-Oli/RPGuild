import { useId, useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AreaDeTexto, AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { ConteudoDoAviso } from '@/features/avisos-gerais/ConteudoDoAviso'
import {
  retirarAviso,
  salvarAviso,
  TEXTO_MAXIMO_DO_AVISO,
  TITULO_MAXIMO_DO_AVISO,
  type AvisoDaAdministracao,
} from '@/lib/api/administracao'
import { mensagemDoErro } from '@/lib/api/formulario'
import { useRecarregarAdministracao } from '@/lib/api/moderacao'
import { avisar } from '@/lib/avisos'
import { diaEHora } from '@/lib/datas'

const dois = (n: number) => String(n).padStart(2, '0')
const dataLocal = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
const horaLocal = (d: Date) => `${dois(d.getHours())}:${dois(d.getMinutes())}`

const jaPassou = (d: Date) => d.getTime() <= Date.now()

/** Escrever um aviso (ou mudar um que existe), com a prévia de como ele aparece para as pessoas. */
export function ModalDoAviso({
  aviso,
  onFechar,
}: {
  /** null: um aviso novo. */
  aviso: AvisoDaAdministracao | null
  onFechar: () => void
}) {
  const id = useId()
  const recarregar = useRecarregarAdministracao()
  const agendado = !!aviso && !aviso.publishedAt
  const [title, setTitle] = useState(aviso?.title ?? '')
  const [text, setText] = useState(aviso?.text ?? '')
  const [quando, setQuando] = useState<'agora' | 'depois'>(agendado ? 'depois' : 'agora')
  const [dia, setDia] = useState(() => (agendado ? dataLocal(new Date(aviso.publishAt)) : ''))
  const [hora, setHora] = useState(() => (agendado ? horaLocal(new Date(aviso.publishAt)) : ''))
  const [conferindo, setConferindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const retirado = !!aviso?.removedAt
  /** Depois de publicado só o texto muda. */
  const podeAgendar = !aviso?.publishedAt
  const publicarEm =
    podeAgendar && quando === 'depois' && dia && hora ? new Date(`${dia}T${hora}`) : null
  const completo =
    !!title.trim() && !!text.trim() && (!podeAgendar || quando === 'agora' || !!publicarEm)

  const fechar = () => {
    if (!enviando) onFechar()
  }

  const agir = async (acao: () => Promise<void>, feito: string) => {
    setErro(null)
    setEnviando(true)
    try {
      await acao()
      avisar(feito)
      onFechar()
      await recarregar()
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setEnviando(false)
    }
  }

  const conferir = () => {
    if (publicarEm && jaPassou(publicarEm)) {
      setErro('Escolha um dia e uma hora que ainda não passaram.')
      return
    }
    setErro(null)
    setConferindo(true)
  }

  const salvar = () =>
    agir(
      () => salvarAviso({ title, text, publishAt: publicarEm?.toISOString() ?? null }, aviso?.id),
      !podeAgendar ? 'Aviso atualizado.' : publicarEm ? 'Aviso agendado.' : 'Aviso publicado.',
    )

  const botaoDeSalvar = !podeAgendar ? 'SALVAR' : publicarEm ? 'AGENDAR' : 'PUBLICAR'

  return (
    <Modal aberto onFechar={fechar} rotuloId={`${id}-t`} className="max-w-[600px]">
      <AreaDeRolagem key={String(conferindo)}>
        <div className="relative flex flex-col gap-4 p-7 max-lg:p-5">
          <FecharModal onClick={fechar} className="top-4 right-4" />
          <h2 id={`${id}-t`} className="m-0 pr-10 font-cinzel text-[21px] leading-7 font-bold">
            {conferindo
              ? 'Como vai aparecer'
              : retirado
                ? 'Aviso retirado'
                : aviso
                  ? 'Mudar o aviso'
                  : 'Novo aviso'}
          </h2>

          {conferindo || retirado ? (
            <>
              <div className="ad-email">
                <ConteudoDoAviso titulo={title.trim()} texto={text.trim()} />
              </div>
              {conferindo && (
                <p className="m-0 text-muted-foreground">
                  {!podeAgendar
                    ? 'Quem já fechou não vê de novo. O texto novo fica no sininho e para quem ainda não leu.'
                    : publicarEm
                      ? `Aparece ${diaEHora(publicarEm.toISOString())}, para todo mundo.`
                      : 'Aparece na hora para quem está no site, e para os outros quando entrarem.'}
                </p>
              )}
              {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
              {conferindo && (
                <div className="flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
                  <Button type="button" disabled={enviando} onClick={() => setConferindo(false)}>
                    VOLTAR
                  </Button>
                  <Button type="button" disabled={enviando} onClick={() => void salvar()}>
                    {enviando ? 'ENVIANDO…' : botaoDeSalvar}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                conferir()
              }}
            >
              <Campo id={`${id}-n`} rotulo="Título">
                <Entrada
                  id={`${id}-n`}
                  value={title}
                  maxLength={TITULO_MAXIMO_DO_AVISO}
                  placeholder="Ex.: Site fora do ar no domingo"
                  onChange={(e) => setTitle(e.target.value)}
                />
              </Campo>
              <Campo id={`${id}-x`} rotulo="Texto">
                <AreaDeTexto
                  id={`${id}-x`}
                  rows={6}
                  value={text}
                  maxLength={TEXTO_MAXIMO_DO_AVISO}
                  placeholder="O que vai acontecer, quando, e o que a pessoa precisa fazer."
                  onChange={(e) => setText(e.target.value)}
                />
              </Campo>
              {podeAgendar && (
                <div className="flex flex-col gap-3">
                  <Escolha
                    rotulo="Quando publicar"
                    opcoes={[
                      { valor: 'agora', rotulo: 'Publicar agora' },
                      { valor: 'depois', rotulo: 'Agendar' },
                    ]}
                    valor={quando}
                    aoMudar={(v) => setQuando(v as 'agora' | 'depois')}
                  />
                  {quando === 'depois' && (
                    <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
                      <Campo id={`${id}-d`} rotulo="Dia">
                        <Entrada
                          id={`${id}-d`}
                          type="date"
                          value={dia}
                          onChange={(e) => setDia(e.target.value)}
                        />
                      </Campo>
                      <Campo id={`${id}-h`} rotulo="Hora">
                        <Entrada
                          id={`${id}-h`}
                          type="time"
                          value={hora}
                          onChange={(e) => setHora(e.target.value)}
                        />
                      </Campo>
                    </div>
                  )}
                </div>
              )}
              {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
              <div className="flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
                {aviso && (
                  <Button
                    type="button"
                    variant="perigo"
                    disabled={enviando}
                    onClick={() =>
                      void agir(
                        () => retirarAviso(aviso.id),
                        agendado ? 'Agendamento cancelado.' : 'O aviso saiu do ar.',
                      )
                    }
                  >
                    {agendado ? 'CANCELAR AGENDAMENTO' : 'TIRAR DO AR'}
                  </Button>
                )}
                <Button type="submit" disabled={enviando || !completo}>
                  VER COMO FICA
                </Button>
              </div>
            </form>
          )}
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
