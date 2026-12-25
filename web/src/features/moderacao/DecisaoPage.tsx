import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { AreaDeTexto, AvisoDoFormulario, Campo } from '@/components/comum/Campos'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { CartaoForaDoAr } from '@/components/comum/ForaDoAr'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import { Voltar } from '@/features/oficina/Voltar'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  COMENTARIO_MAXIMO,
  useContestar,
  useDecisao,
  type Contestacao,
  type Decisao,
} from '@/lib/api/moderacao'
import { useErroDeQueda } from '@/lib/api/useErroDeQueda'
import { diaEHora } from '@/lib/datas'
import { Fala } from './Fala'
import { nomeDoMotivo } from './textos'

function FormularioDaContestacao({ id }: { id: string }) {
  const contestar = useContestar(id)
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const enviar = async () => {
    setErro(null)
    setEnviando(true)
    try {
      await contestar(texto.trim())
    } catch (e) {
      setErro(mensagemDoErro(e))
      setEnviando(false)
    }
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        void enviar()
      }}
    >
      <Campo
        id="md-contestar"
        rotulo="Não concorda? Conte por quê"
        mensagem="Dá para contestar uma vez. A resposta chega no sininho e por e-mail."
      >
        <AreaDeTexto
          id="md-contestar"
          value={texto}
          maxLength={COMENTARIO_MAXIMO}
          placeholder="Ex.: a criação é minha, e o texto foi escrito do zero."
          onChange={(e) => setTexto(e.target.value)}
        />
      </Campo>
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
      <Button type="submit" className="self-end max-sm:w-full" disabled={enviando || !texto.trim()}>
        {enviando ? 'ENVIANDO…' : 'CONTESTAR'}
      </Button>
    </form>
  )
}

const titulo = (d: Decisao): string => {
  if (d.action !== 'remove') return `Aviso sobre ${d.name}`
  return d.appeal?.accepted ? `${d.name} voltou ao ar` : `${d.name} saiu do ar`
}

const situacao = (d: Decisao): string => {
  const aceita = d.appeal?.accepted
  if (d.action === 'remove')
    return aceita
      ? 'A sua contestação foi aceita e a criação voltou ao ar.'
      : 'Ela não aparece mais na Comunidade nem abre pelo link. Continua na sua oficina, só para você, e quem já tinha salvado fica com a cópia.'
  return aceita
    ? 'A sua contestação foi aceita e o aviso foi retirado.'
    : 'A criação continua no ar. Se acontecer de novo, ela pode sair.'
}

function RespostaDaContestacao({ c }: { c: Contestacao }) {
  if (c.accepted === null)
    return (
      <p className="m-0 text-muted-foreground">
        A administração ainda vai responder. Você recebe um aviso no sininho e por e-mail.
      </p>
    )
  return (
    <Fala titulo="Resposta da administração" quando={c.answeredAt ?? c.createdAt}>
      {c.answer ?? (c.accepted ? 'Contestação aceita.' : 'A decisão foi mantida.')}
    </Fala>
  )
}

/** A decisão da administração sobre uma criação minha (`/moderacao/:id`), com a contestação. */
export function DecisaoPage() {
  const { id = '' } = useParams()
  const { data: d, error } = useDecisao(id)
  const queda = useErroDeQueda(error)

  if (!d) {
    return (
      <Pagina>
        {error && !queda ? (
          <EstadoVazio
            titulo="Decisão não encontrada"
            texto="O link está incompleto, ou a decisão é sobre a criação de outra conta."
            acoes={
              <Button asChild>
                <Link to="/oficina">MINHA OFICINA</Link>
              </Button>
            }
          />
        ) : (
          <CartaoForaDoAr />
        )}
      </Pagina>
    )
  }

  return (
    <Pagina>
      <div className="mx-auto flex max-w-[680px] flex-col gap-5">
        <Voltar para="/oficina">Minha oficina</Voltar>
        <div className="flex flex-col gap-1">
          <TituloDaPagina className="[&_h1]:[overflow-wrap:anywhere]">{titulo(d)}</TituloDaPagina>
          <p className="m-0 text-muted-foreground">
            Alguém denunciou a sua criação, e a administração analisou em {diaEHora(d.createdAt)}.
          </p>
        </div>
        <section className="flex flex-col gap-4 rounded-[18px] border bg-papiro p-5 lg:p-6">
          {d.reason && (
            <p className="m-0">
              <strong>Motivo:</strong> {nomeDoMotivo(d.reason)}
            </p>
          )}
          {d.comment && (
            <Fala titulo="O que a administração escreveu" quando={d.createdAt}>
              {d.comment}
            </Fala>
          )}
          <p className="m-0 text-muted-foreground">{situacao(d)}</p>
        </section>
        <section
          aria-label="Contestação"
          className="flex flex-col gap-4 rounded-[18px] border bg-papiro p-5 lg:p-6"
        >
          {d.appeal ? (
            <>
              <Fala titulo="A sua contestação" quando={d.appeal.createdAt}>
                {d.appeal.text}
              </Fala>
              <RespostaDaContestacao c={d.appeal} />
            </>
          ) : (
            <FormularioDaContestacao id={d.id} />
          )}
        </section>
      </div>
    </Pagina>
  )
}
