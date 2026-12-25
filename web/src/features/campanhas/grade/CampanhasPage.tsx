import { Mail, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import { useCampanha, useGrade, useMeusConvites, type MeuConvite } from '@/lib/api/campanhas'
import { useUsuario } from '@/lib/api/me'
import { CampanhasCanceladas } from '../canceladas/CampanhasCanceladas'
import { ModalSaida } from '../pagina/ModalSaida'
import { CardDaCampanha } from './CardDaCampanha'
import { ModalNovaCampanha } from './ModalNovaCampanha'
import { useOrdemDaGrade } from './useOrdemDaGrade'

/** Aviso de convite pendente no topo da grade. */
function AvisoDeConvite({ convite, atraso }: { convite: MeuConvite; atraso: number }) {
  return (
    <div
      className="camp-entra flex flex-wrap items-center gap-4 rounded-[18px] border border-vinho bg-papiro px-5 py-4 max-lg:gap-3 max-lg:px-4"
      style={{ animationDelay: `${atraso}ms` }}
    >
      <span className="flex text-vinho">
        <Mail aria-hidden="true" size={22} strokeWidth={1.6} />
      </span>
      <div className="min-w-0 flex-[1_1_240px]">
        <div className="font-semibold break-words">Convite: {convite.campaign.name}</div>
        <div className="text-[15px] leading-5 text-muted-foreground">
          {convite.gm.name} te convidou para ser jogador.
        </div>
      </div>
      <Button asChild size="linha" className="max-lg:w-full">
        <Link to={`/convites/${convite.id}`}>VER CONVITE</Link>
      </Button>
    </div>
  )
}

/** O "Sair da campanha" do jogador, sem entrar nela (busca o pedido que já existe). */
function SairPelaGrade({
  id,
  aberto,
  onFechar,
}: {
  id: string
  aberto: boolean
  onFechar: () => void
}) {
  const campanha = useCampanha(id)
  return <ModalSaida aberto={aberto} onFechar={onFechar} detalhe={campanha.data} />
}

export function CampanhasPage() {
  const { usuario } = useUsuario()
  const grade = useGrade()
  const convites = useMeusConvites()
  const { itens, refDaGrade, alca } = useOrdemDaGrade(grade.data)
  const [novaAberta, setNovaAberta] = useState(false)
  /** A campanha do "Sair da campanha"; fica ao fechar, para o modal sumir com o conteúdo. */
  const [saindoDe, setSaindoDe] = useState<string | null>(null)
  const [saidaAberta, setSaidaAberta] = useState(false)

  const vazia = grade.data?.length === 0
  const abrirNova = () => setNovaAberta(true)

  return (
    <Pagina>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6 border-b pb-6 max-lg:mb-6 max-lg:flex-col max-lg:items-stretch max-lg:gap-4 max-lg:pb-5">
        <div className="flex flex-col gap-2">
          <TituloDaPagina>Campanhas</TituloDaPagina>
          {!vazia && (
            <p className="m-0 max-w-[640px] text-muted-foreground">
              As campanhas em que você é mestre ou jogador.
            </p>
          )}
        </div>
        <Button type="button" onClick={abrirNova}>
          <Plus aria-hidden="true" size={18} strokeWidth={1.6} /> NOVA CAMPANHA
        </Button>
      </div>

      {convites.data && convites.data.length > 0 && (
        <div className="mb-8 flex flex-col gap-3 max-lg:mb-6">
          {convites.data.map((c, i) => (
            <AvisoDeConvite key={c.id} convite={c} atraso={i * 80} />
          ))}
        </div>
      )}

      <CampanhasCanceladas />

      {grade.isError && !grade.data && (
        <p className="m-0 rounded-[18px] border bg-papiro px-5 py-4 text-muted-foreground">
          Não foi possível carregar as campanhas. Tente de novo.
        </p>
      )}

      {vazia && (
        <EstadoVazio
          titulo="Nenhuma campanha ainda"
          texto="Você ainda não tem campanhas. Crie a primeira ou peça um convite ao seu mestre."
          acoes={
            <>
              <Button type="button" onClick={abrirNova}>
                CRIAR CAMPANHA
              </Button>
              <Button asChild>
                <Link to="/taberna">IR PARA A TABERNA</Link>
              </Button>
            </>
          }
        />
      )}

      {itens && itens.length > 0 && (
        <div
          ref={refDaGrade}
          className="relative grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-6 max-lg:gap-4"
        >
          {itens.map((item, i) =>
            item.tipo === 'esqueleto' ? (
              <div
                key="esqueleto"
                aria-hidden="true"
                className="camp-esqueleto"
                style={{ minHeight: item.altura }}
              />
            ) : (
              <CardDaCampanha
                key={item.card.id}
                card={item.card}
                meuId={usuario?.id}
                arrastando={item.arrastando}
                atraso={80 + i * 80}
                alca={alca(item.card.id)}
                onSair={() => {
                  setSaindoDe(item.card.id)
                  setSaidaAberta(true)
                }}
              />
            ),
          )}
        </div>
      )}

      {saindoDe && (
        <SairPelaGrade
          key={saindoDe}
          id={saindoDe}
          aberto={saidaAberta}
          onFechar={() => setSaidaAberta(false)}
        />
      )}
      <ModalNovaCampanha aberto={novaAberta} onFechar={() => setNovaAberta(false)} />
    </Pagina>
  )
}
