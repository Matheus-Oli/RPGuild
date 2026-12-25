import { FileText, Info, Pencil, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EscolhaDaCorDaBandeja } from '@/components/comum/EscolhaDaCorDaBandeja'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { PaginaEmEspera } from '@/components/comum/ForaDoAr'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import { CartaoDaAdministracao } from '@/features/administracao/CartaoDaAdministracao'
import { CartaoDaOficina } from '@/features/oficina/CartaoDaOficina'
import { LinkDeConvite } from '@/features/links-de-convite/LinkDeConvite'
import { useUsuario, type Perfil } from '@/lib/api/me'
import { TourDaTela } from '@/features/tours/TourDaTela'
import { tourDoPerfil } from '@/features/tours/definicoes/perfil'
import { linkDeCadastro, linkDeLogin } from '@/lib/rotas'
import { cn } from '@/lib/utils'
import { BaixarApp } from './BaixarApp'
import { CartaoDoPerfil } from './CartaoDoPerfil'
import { Conta } from './Conta'
import { Dados } from './Dados'
import { EditarPerfil } from './EditarPerfil'
import { EstatisticasDeRolagem } from './EstatisticasDeRolagem'
import { Grupo } from './Grupo'
import { Preferencias } from './Preferencias'

function PerfilLogado({ usuario }: { usuario: Perfil }) {
  const [editando, setEditando] = useState(false)
  const [personalizando, setPersonalizando] = useState(false)

  return (
    <Pagina>
      <TourDaTela tour={tourDoPerfil} pronto={!editando && !personalizando} />
      <div className="mb-6">
        <TituloDaPagina>Perfil</TituloDaPagina>
      </div>
      {/* No celular as duas colunas viram uma só, e as Preferências descem para o fim (`order-last`). */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="contents min-w-0 flex-col gap-5 lg:flex">
          <section
            aria-label="Meu perfil"
            data-tour="perfil-cartao"
            className="relative flex min-w-0 flex-auto scroll-mt-24 flex-col rounded-[18px] border bg-papiro p-5 lg:p-7"
          >
            {editando ? (
              <EditarPerfil usuario={usuario} onFechar={() => setEditando(false)} />
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setEditando(true)}
                  className="pf-link absolute top-4 right-5"
                >
                  <Pencil aria-hidden="true" size={15} strokeWidth={2} /> Editar
                </button>
                <CartaoDoPerfil pessoa={usuario} meu />
              </>
            )}
          </section>
          <BaixarApp />
          <div className="order-last flex min-w-0 flex-col gap-5">
            <Preferencias meuId={usuario.id} />
            {personalizando && <Conta usuario={usuario} />}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <section
            aria-labelledby="pf-bandejas"
            data-tour="perfil-bandejas"
            className="flex flex-col gap-3 rounded-[18px] border bg-papiro p-5 lg:p-6"
          >
            <h2 id="pf-bandejas" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
              Bandejas
            </h2>
            <EscolhaDaCorDaBandeja className="pf-bandejas" />
          </section>
          <Dados
            aberto={personalizando}
            onAbrir={() => setPersonalizando(true)}
            onFechar={() => setPersonalizando(false)}
          />
          <EstatisticasDeRolagem nick={usuario.nick} meu />
          <CartaoDaOficina
            texto="Crie armas, magias, classes e o que mais quiser, de qualquer sistema. Publique ou mande por link, e leve para as suas campanhas."
            para="/oficina"
            botao="ABRIR OFICINA"
          />
          {usuario.isAdmin && <CartaoDaAdministracao />}
          <div className={cn('grid flex-auto gap-5', !personalizando && 'md:grid-cols-2')}>
            {!personalizando && <Conta usuario={usuario} />}
            <Grupo titulo="Convite de amizade" tour="perfil-convite">
              <div className="border-t pt-3">
                <LinkDeConvite />
              </div>
            </Grupo>
          </div>
        </div>
        <section
          aria-label="Sobre o site"
          className="order-last flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-[18px] border bg-papiro px-5 py-4 lg:col-span-2 lg:px-6"
        >
          <h2 className="m-0 font-cinzel text-[19px] leading-7 font-bold">Sobre o site</h2>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <Link to="/privacidade" className="pf-link">
              <ShieldCheck aria-hidden="true" size={16} /> Privacidade
            </Link>
            <Link to="/termos" className="pf-link">
              <FileText aria-hidden="true" size={16} /> Termos de uso
            </Link>
            <Link to="/creditos" className="pf-link">
              <Info aria-hidden="true" size={16} /> Créditos
            </Link>
          </div>
        </section>
      </div>
    </Pagina>
  )
}

/** O Perfil abre sem login; sem conta, mostra o empty state "necessário cadastro". */
export function PerfilPage() {
  const { status, usuario } = useUsuario()

  if (status === 'verificando') return <PaginaEmEspera />
  if (status === 'logado' && usuario) return <PerfilLogado key={usuario.id} usuario={usuario} />

  return (
    <Pagina>
      <div className="mb-6 border-b pb-5 lg:hidden">
        <TituloDaPagina>Perfil</TituloDaPagina>
      </div>
      <EstadoVazio
        titulo="Sua ficha de aventureiro"
        texto="Para ter um perfil, crie sua conta. Leva menos de um minuto."
        acoes={
          <>
            <Button asChild>
              <Link to={linkDeCadastro('/perfil')}>CRIAR CONTA</Link>
            </Button>
            <Button asChild>
              <Link to={linkDeLogin('/perfil')}>ENTRAR</Link>
            </Button>
          </>
        }
      />
    </Pagina>
  )
}
