import { useId, useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AreaDeTexto, AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { Fala } from '@/features/moderacao/Fala'
import {
  bloquearConta,
  desbloquearConta,
  DIAS_MAXIMOS_DE_SUSPENSAO,
  MOTIVO_MAXIMO_DO_BLOQUEIO,
  type Conta,
} from '@/lib/api/administracao'
import { mensagemDoErro } from '@/lib/api/formulario'
import { useRecarregarAdministracao } from '@/lib/api/moderacao'
import { avisar } from '@/lib/avisos'
import { diaDoMes, diaEHora, quandoFoi } from '@/lib/datas'

type Passo = 'conta' | 'suspender' | 'banir'

const OUTRO = 'outro'
const PRAZOS = [
  { valor: '1', rotulo: '1 dia' },
  { valor: '7', rotulo: '7 dias' },
  { valor: '30', rotulo: '30 dias' },
  { valor: OUTRO, rotulo: 'Outro prazo' },
]

const campanhas = (n: number) => (n === 1 ? '1 campanha' : `${n} campanhas`)
const jogadores = (n: number) => (n === 1 ? '1 jogador' : `${n} jogadores`)

const daquiA = (dias: number) => new Date(Date.now() + dias * 86_400_000).toISOString()

/** O que o bloqueio faz com as campanhas em que a pessoa é mestre. */
function efeitoNasCampanhas(c: Conta, passo: Passo): string {
  if (!c.gmCampaigns) return 'Não é mestre de nenhuma campanha.'
  const quantas = campanhas(c.gmCampaigns)
  if (passo === 'suspender')
    return `É mestre de ${quantas}. ${c.gmCampaigns === 1 ? 'Ela continua' : 'Elas continuam'}, e ${
      c.affectedPlayers === 1 ? '1 jogador recebe' : `${c.affectedPlayers} jogadores recebem`
    } um aviso, sem o motivo.`
  return `${quantas} com ${jogadores(c.affectedPlayers)} ${
    c.gmCampaigns === 1 ? 'será cancelada' : 'serão canceladas'
  }. Os jogadores são avisados e têm 30 dias para baixar as coisas e levar para a oficina. Se você desfizer nesse prazo, ${
    c.gmCampaigns === 1 ? 'ela volta' : 'elas voltam'
  }.`
}

/** Uma conta, com suspender, banir e desfazer. */
export function ModalDaConta({ conta: c, onFechar }: { conta: Conta; onFechar: () => void }) {
  const id = useId()
  const recarregar = useRecarregarAdministracao()
  const [passo, setPasso] = useState<Passo>('conta')
  const [prazo, setPrazo] = useState('7')
  const [outroPrazo, setOutroPrazo] = useState('')
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const dias = Number(prazo === OUTRO ? outroPrazo : prazo)
  const prazoVale = Number.isInteger(dias) && dias >= 1 && dias <= DIAS_MAXIMOS_DE_SUSPENSAO

  const fechar = () => {
    if (!enviando) onFechar()
  }

  const agir = async (acao: () => Promise<void>, aviso: string) => {
    setErro(null)
    setEnviando(true)
    try {
      await acao()
      avisar(aviso)
      onFechar()
      await recarregar()
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setEnviando(false)
    }
  }

  const ir = (para: Passo) => {
    setErro(null)
    setPasso(para)
  }

  return (
    <Modal aberto onFechar={fechar} rotuloId={`${id}-t`} className="max-w-[560px]">
      <AreaDeRolagem key={passo}>
        <div className="relative flex flex-col gap-4 p-7 max-lg:p-5">
          <FecharModal onClick={fechar} className="top-4 right-4" />
          <h2
            id={`${id}-t`}
            className="m-0 pr-10 font-cinzel text-[21px] leading-7 font-bold [overflow-wrap:anywhere]"
          >
            {passo === 'conta'
              ? c.name
              : passo === 'suspender'
                ? `Suspender ${c.name}`
                : `Banir ${c.name}`}
          </h2>

          {passo === 'conta' ? (
            <>
              <dl className="ad-dados">
                <dt>Nick</dt>
                <dd>@{c.nick}</dd>
                <dt>E-mail</dt>
                <dd>{c.email}</dd>
                <dt>Conta criada</dt>
                <dd>{new Date(c.createdAt).toLocaleDateString('pt-BR')}</dd>
                <dt>Último acesso</dt>
                <dd>{c.lastSeenAt ? quandoFoi(c.lastSeenAt) : 'Sem acesso recente'}</dd>
                <dt>Como mestre</dt>
                <dd>
                  {c.gmCampaigns
                    ? `${campanhas(c.gmCampaigns)}, ${jogadores(c.affectedPlayers)}`
                    : 'Nenhuma campanha'}
                </dd>
              </dl>
              {c.block && (
                <div className="border-t pt-4">
                  <Fala
                    titulo={
                      c.block.until ? `Suspensa até ${diaEHora(c.block.until)}` : 'Conta banida'
                    }
                    quando={c.block.since}
                  >
                    {c.block.reason}
                  </Fala>
                </div>
              )}
              {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
              {c.isAdmin ? (
                <p className="m-0 text-muted-foreground">
                  Contas da administração não podem ser suspensas nem banidas.
                </p>
              ) : (
                <div className="mt-1 flex justify-end gap-3 max-sm:flex-col max-sm:[&>*]:w-full">
                  {c.block ? (
                    <Button
                      type="button"
                      disabled={enviando}
                      onClick={() =>
                        void agir(
                          () => desbloquearConta(c.id),
                          `${c.name} já pode entrar de novo. O aviso vai por e-mail.`,
                        )
                      }
                    >
                      {enviando
                        ? 'DESFAZENDO…'
                        : c.block.until
                          ? 'DESFAZER SUSPENSÃO'
                          : 'DESFAZER BANIMENTO'}
                    </Button>
                  ) : (
                    <Button type="button" onClick={() => ir('suspender')}>
                      SUSPENDER
                    </Button>
                  )}
                  {(!c.block || c.block.until) && (
                    <Button
                      type="button"
                      variant="perigo"
                      disabled={enviando}
                      onClick={() => ir('banir')}
                    >
                      BANIR
                    </Button>
                  )}
                </div>
              )}
            </>
          ) : (
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                void agir(
                  () => bloquearConta(c.id, passo === 'banir' ? null : dias, motivo),
                  passo === 'banir'
                    ? `A conta de ${c.name} foi banida.`
                    : `A conta de ${c.name} foi suspensa.`,
                )
              }}
            >
              {passo === 'suspender' && (
                <div className="flex flex-col gap-3">
                  <Escolha opcoes={PRAZOS} valor={prazo} aoMudar={setPrazo} rotulo="Prazo" />
                  {prazo === OUTRO && (
                    <Campo
                      id={`${id}-d`}
                      rotulo="Quantos dias"
                      mensagem={`De 1 a ${DIAS_MAXIMOS_DE_SUSPENSAO}.`}
                    >
                      <Entrada
                        id={`${id}-d`}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={DIAS_MAXIMOS_DE_SUSPENSAO}
                        className="max-w-[140px]"
                        value={outroPrazo}
                        onChange={(e) => setOutroPrazo(e.target.value)}
                      />
                    </Campo>
                  )}
                  {prazoVale && (
                    <p className="m-0 text-muted-foreground">
                      Acaba sozinha em {diaDoMes(daquiA(dias))}.
                    </p>
                  )}
                </div>
              )}
              <Campo
                id={`${id}-m`}
                rotulo="Motivo"
                mensagem="A pessoa lê isto no e-mail e ao tentar entrar."
              >
                <AreaDeTexto
                  id={`${id}-m`}
                  value={motivo}
                  maxLength={MOTIVO_MAXIMO_DO_BLOQUEIO}
                  placeholder="Ex.: ofensas a outras pessoas nos textos da oficina."
                  onChange={(e) => setMotivo(e.target.value)}
                />
              </Campo>
              <p className="ad-nota">
                {passo === 'banir' &&
                  'Sai do site na hora e não pode criar outra conta com esse e-mail. '}
                {passo === 'suspender' && 'Sai do site na hora. '}
                {efeitoNasCampanhas(c, passo)}
              </p>
              {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
              <div className="flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
                <Button type="button" disabled={enviando} onClick={() => ir('conta')}>
                  VOLTAR
                </Button>
                <Button
                  type="submit"
                  variant="perigo"
                  disabled={enviando || !motivo.trim() || (passo === 'suspender' && !prazoVale)}
                >
                  {enviando ? 'ENVIANDO…' : passo === 'banir' ? 'BANIR A CONTA' : 'SUSPENDER'}
                </Button>
              </div>
            </form>
          )}
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
