import { useId, useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AreaDeTexto, AvisoDoFormulario, Campo } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { Rotulado } from '@/features/homebrew/campos'
import { Fala } from '@/features/moderacao/Fala'
import { MOTIVOS, nomeDoMotivo } from '@/features/moderacao/textos'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  COMENTARIO_MAXIMO,
  decidir,
  useRecarregarAdministracao,
  verEmail,
  type CriacaoDenunciada,
  type Motivo,
} from '@/lib/api/moderacao'
import { avisar } from '@/lib/avisos'
import { CriacaoInteira } from './CriacaoInteira'

type Passo = 'analisar' | 'escrever' | 'conferir'

/** O motivo que mais aparece nas denúncias, para já vir escolhido. */
const maisComum = ({ reports }: CriacaoDenunciada): Motivo => {
  const vezes = (m: Motivo) => reports.filter((r) => r.reason === m).length
  return [...MOTIVOS].sort((a, b) => vezes(b.valor) - vezes(a.valor))[0].valor
}

/** Analisar uma criação denunciada: ignorar, ou escrever para o autor e conferir o e-mail antes. */
export function ModalDaDenuncia({
  criacao: c,
  onFechar,
}: {
  criacao: CriacaoDenunciada
  onFechar: () => void
}) {
  const id = useId()
  const recarregar = useRecarregarAdministracao()
  const [passo, setPasso] = useState<Passo>('analisar')
  const [action, setAction] = useState<'warn' | 'remove'>('remove')
  const [reason, setReason] = useState<Motivo>(() => maisComum(c))
  const [comment, setComment] = useState('')
  const [email, setEmail] = useState<{ subject: string; text: string } | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const fechar = () => {
    if (!enviando) onFechar()
  }

  const agir = async (acao: () => Promise<void>) => {
    setErro(null)
    setEnviando(true)
    try {
      await acao()
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setEnviando(false)
    }
  }

  const terminar = async (aviso: string) => {
    avisar(aviso)
    onFechar()
    await recarregar()
  }

  const ignorar = () =>
    agir(async () => {
      await decidir(c.id, { action: 'ignore' })
      await terminar('Denúncia ignorada. O autor não foi avisado.')
    })

  const conferir = () =>
    agir(async () => {
      setEmail(await verEmail(c.id, { action, reason, comment }))
      setPasso('conferir')
    })

  const enviar = () =>
    agir(async () => {
      await decidir(c.id, { action, reason, comment })
      await terminar(
        action === 'remove' ? `${c.name} saiu do ar.` : 'O autor vai receber o seu aviso.',
      )
    })

  const escrever = (a: 'warn' | 'remove') => {
    setAction(a)
    setPasso('escrever')
  }

  return (
    <Modal aberto onFechar={fechar} rotuloId={`${id}-t`} className="max-w-[640px]">
      <AreaDeRolagem key={passo}>
        <div className="relative flex flex-col gap-4 p-7 max-lg:p-5">
          <FecharModal onClick={fechar} className="top-4 right-4" />
          <h2
            id={`${id}-t`}
            className="m-0 pr-10 font-cinzel text-[21px] leading-7 font-bold [overflow-wrap:anywhere]"
          >
            {passo === 'analisar'
              ? c.name
              : passo === 'escrever'
                ? action === 'remove'
                  ? `Tirar ${c.name} do ar`
                  : `Advertir sobre ${c.name}`
                : 'Conferir o e-mail'}
          </h2>

          {passo === 'analisar' && (
            <>
              <CriacaoInteira criacao={c} />
              <section
                aria-label="Denúncias"
                className="flex flex-col gap-4 border-t pt-4 text-[16px]"
              >
                {c.reports.map((r) => (
                  <Fala
                    key={r.reporter.nick}
                    titulo={`${nomeDoMotivo(r.reason)} · por @${r.reporter.nick}`}
                    quando={r.createdAt}
                  >
                    {r.text ?? 'Sem explicação.'}
                  </Fala>
                ))}
              </section>
              {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
              <div className="mt-1 flex flex-wrap justify-end gap-3 max-sm:flex-col max-sm:[&>*]:w-full">
                <Button type="button" onClick={() => void ignorar()} disabled={enviando}>
                  {enviando ? 'IGNORANDO…' : 'IGNORAR'}
                </Button>
                <Button type="button" onClick={() => escrever('warn')} disabled={enviando}>
                  SÓ ADVERTIR
                </Button>
                <Button
                  type="button"
                  variant="perigo"
                  onClick={() => escrever('remove')}
                  disabled={enviando}
                >
                  TIRAR DO AR
                </Button>
              </div>
            </>
          )}

          {passo === 'escrever' && (
            <>
              <Rotulado titulo="Motivo" dica="O autor vai ler este motivo.">
                <Escolha
                  rotulo="Motivo"
                  valor={reason}
                  opcoes={MOTIVOS}
                  aoMudar={(m) => setReason(m as Motivo)}
                />
              </Rotulado>
              <Campo
                id={`${id}-c`}
                rotulo={`O que você quer dizer para ${c.author.name}?`}
                mensagem="Entra no e-mail junto com o motivo e o que acontece agora. Quem denunciou não é citado."
              >
                <AreaDeTexto
                  id={`${id}-c`}
                  value={comment}
                  maxLength={COMENTARIO_MAXIMO}
                  placeholder="Ex.: a descrição é igual à do livro. Se quiser publicar, escreva com as suas palavras."
                  onChange={(e) => setComment(e.target.value)}
                />
              </Campo>
              {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
              <div className="mt-1 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
                <Button type="button" onClick={() => setPasso('analisar')} disabled={enviando}>
                  VOLTAR
                </Button>
                <Button
                  type="button"
                  onClick={() => void conferir()}
                  disabled={enviando || !comment.trim()}
                >
                  {enviando ? 'MONTANDO…' : 'VER O E-MAIL'}
                </Button>
              </div>
            </>
          )}

          {passo === 'conferir' && (
            <>
              <p className="m-0 text-[15px] leading-5 text-muted-foreground">
                {email
                  ? `É isto que ${c.author.name} vai receber. Nada foi enviado ainda.`
                  : 'O autor não tem mais conta: ninguém recebe e-mail.'}
              </p>
              {email && (
                <div className="ad-email">
                  <strong>{email.subject}</strong>
                  <p>{email.text}</p>
                </div>
              )}
              {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
              <div className="mt-1 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
                <Button type="button" onClick={() => setPasso('escrever')} disabled={enviando}>
                  VOLTAR
                </Button>
                <Button
                  type="button"
                  variant={action === 'remove' ? 'perigo' : 'default'}
                  onClick={() => void enviar()}
                  disabled={enviando}
                >
                  {enviando
                    ? 'ENVIANDO…'
                    : action === 'remove'
                      ? 'TIRAR DO AR E ENVIAR'
                      : 'ENVIAR AVISO'}
                </Button>
              </div>
            </>
          )}
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
