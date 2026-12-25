import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Plus, UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { Avatar } from '@/components/comum/Avatar'
import { AreaDeTexto, AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import {
  chaveDasCampanhas,
  chaveDaCampanha,
  criarCampanha,
  recusadosDoErro,
  textoDoMotivo,
  useSistemas,
} from '@/lib/api/campanhas'
import { aplicarErrosDaApi } from '@/lib/api/formulario'
import { levarParaACampanha } from '@/lib/api/oficina'
import { useAmigos, type Pessoa } from '@/lib/api/taberna'
import { avisar } from '@/lib/avisos'
import { NADA_DA_OFICINA, totalDaOficina, useDaOficina } from '@/features/oficina/daOficina'
import { EscolherDaOficina } from '@/features/oficina/EscolherDaOficina'
import { EscolherImagem } from '../EscolherImagem'
import { BANNER, CAPA, pathParaSalvar, type ImagemNoForm } from '../imagens'
import { bateComABusca, descricaoParaApi, esquemaDaDescricao, esquemaDoNome } from '../regras'
import { listaDeNomes } from '../textos'
import { Escolha } from '@/components/comum/Escolha'

/** Quantas sugestões de amigos aparecem de uma vez. */
const SUGESTOES = 6

const esquema = z.object({
  system: z.string().min(1, 'Escolha o sistema.'),
  name: esquemaDoNome,
  description: esquemaDaDescricao,
})

type Dados = z.infer<typeof esquema>

const SEM_IMAGEM: ImagemNoForm = { tipo: 'removida' }

interface ModalNovaCampanhaProps {
  aberto: boolean
  onFechar: () => void
}

/** "Nova campanha": dados, capa, banner e convidados (amigos da Taberna). */
export function ModalNovaCampanha({ aberto, onFechar }: ModalNovaCampanhaProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const sistemas = useSistemas()
  const amigos = useAmigos()
  const [capa, setCapa] = useState<ImagemNoForm>(SEM_IMAGEM)
  const [banner, setBanner] = useState<ImagemNoForm>(SEM_IMAGEM)
  const [convidados, setConvidados] = useState<Pessoa[]>([])
  const [busca, setBusca] = useState('')
  const [daOficina, setDaOficina] = useState(NADA_DA_OFICINA)
  const [erroGeral, setErroGeral] = useState<string | null>(null)

  const padrao = sistemas.data?.find((s) => s.isActive)?.slug ?? ''
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({
    resolver: zodResolver(esquema),
    values: { system: padrao, name: '', description: '' },
    resetOptions: { keepDirtyValues: true },
  })

  const sistema = useWatch({ control, name: 'system' })
  const oficina = useDaOficina(sistema)

  const fechar = () => {
    if (isSubmitting) return
    onFechar()
    reset()
    setCapa(SEM_IMAGEM)
    setBanner(SEM_IMAGEM)
    setConvidados([])
    setBusca('')
    setDaOficina(NADA_DA_OFICINA)
    setErroGeral(null)
  }

  const escolhidos = new Set(convidados.map((c) => c.userId))
  const sugestoes = (amigos.data ?? [])
    .filter((a) => !escolhidos.has(a.userId) && bateComABusca(a, busca))
    .slice(0, SUGESTOES)

  const criar = async (dados: Dados) => {
    setErroGeral(null)
    try {
      const [coverPath, bannerPath] = await Promise.all([
        pathParaSalvar(capa, CAPA, null),
        pathParaSalvar(banner, BANNER, null),
      ])
      const criada = await criarCampanha({
        system: dados.system,
        name: dados.name.trim(),
        description: descricaoParaApi(dados.description),
        coverPath,
        bannerPath,
        invitees: convidados.map((c) => c.userId),
      })
      // A campanha já existe: se as criações não forem, dá para trazer depois, no Homebrew.
      const levou = totalDaOficina(daOficina)
        ? await levarParaACampanha(criada.id, daOficina).then(
            () => true,
            () => false,
          )
        : null
      if (!levou) queryClient.setQueryData(chaveDaCampanha(criada.id), criada)
      void queryClient.invalidateQueries({ queryKey: chaveDasCampanhas })
      fechar()
      if (levou === false) {
        avisar(
          'Campanha criada, mas as criações da oficina não foram. Ligue o Homebrew nas Configurações e traga de lá.',
          'erro',
        )
      } else {
        avisar(
          [
            'Campanha criada.',
            convidados.length > 0 && 'Os convites foram enviados.',
            levou && 'As criações da oficina estão no Homebrew, escondidas.',
          ]
            .filter(Boolean)
            .join(' '),
        )
      }
      void navigate(`/campanhas/${criada.id}`)
    } catch (erro) {
      const recusados = recusadosDoErro(erro)
      if (recusados.length > 0) {
        const porId = new Map(convidados.map((c) => [c.userId, c.name]))
        setErroGeral(
          `Ninguém foi convidado, e a campanha não foi criada: ${listaDeNomes(
            recusados.map((r) => `${porId.get(r.userId) ?? 'alguém'} (${textoDoMotivo(r.reason)})`),
          )}. Tire da lista e tente de novo.`,
        )
        return
      }
      setErroGeral(aplicarErrosDaApi(erro, setError, ['system', 'name', 'description']))
    }
  }

  return (
    <Modal
      aberto={aberto}
      onFechar={fechar}
      rotuloId="nova-campanha-titulo"
      className="nc-folha max-w-[760px] lg:max-h-[min(860px,calc(100dvh-48px))]"
    >
      <form onSubmit={handleSubmit(criar)} noValidate className="flex min-h-0 flex-col">
        <div className="flex flex-none items-start justify-between gap-4 border-b border-[rgb(var(--tinta-rgb)/0.12)] px-6 pt-6 pb-3.5 max-lg:px-[18px] max-lg:pt-5">
          <div className="flex flex-col gap-1">
            <h2
              id="nova-campanha-titulo"
              className="m-0 font-cinzel text-[26px] leading-[34px] font-bold max-lg:text-[22px] max-lg:leading-[30px]"
            >
              Nova campanha
            </h2>
            <span className="text-[15px] leading-5 text-muted-foreground">
              Quem cria a campanha é o mestre.
            </span>
          </div>
          <FecharModal
            onClick={fechar}
            className="static flex-none bg-[rgb(var(--papiro-escuro-rgb)/0.45)]"
          />
        </div>

        <div className="sem-barra flex min-h-0 flex-auto flex-col gap-6 overflow-y-auto overscroll-contain p-6 max-lg:p-[18px]">
          <section className="flex flex-col gap-4">
            <h3 className="m-0 font-cinzel text-lg leading-6 font-bold">Dados da campanha</h3>
            <Campo id="nc-sistema" rotulo="Sistema" erro={errors.system?.message}>
              <Controller
                control={control}
                name="system"
                render={({ field }) => (
                  <Escolha
                    id="nc-sistema"
                    rotulo="Sistema"
                    valor={field.value}
                    opcoes={(sistemas.data ?? []).map((s) => ({
                      valor: s.slug,
                      rotulo: s.isActive ? s.name : `${s.name} · em breve`,
                      desligada: !s.isActive,
                    }))}
                    aoMudar={(v) => {
                      field.onChange(v)
                      setDaOficina(NADA_DA_OFICINA)
                    }}
                  />
                )}
              />
            </Campo>
            <Campo id="nc-nome" rotulo="Nome" erro={errors.name?.message}>
              <Entrada
                id="nc-nome"
                placeholder="Ex.: A vila abandonada"
                autoComplete="off"
                invalido={!!errors.name}
                {...register('name')}
              />
            </Campo>
            <Campo id="nc-desc" rotulo="Descrição" erro={errors.description?.message}>
              <AreaDeTexto
                id="nc-desc"
                placeholder="Do que se trata a campanha, tom, regras da mesa…"
                invalido={!!errors.description}
                {...register('description')}
              />
            </Campo>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-4 max-sm:grid-cols-1">
              <EscolherImagem
                rotulo="Capa"
                dica="Aparece no card da campanha. Quadrada ou 4:3."
                formato={CAPA}
                estado={capa}
                onMudar={setCapa}
              />
              <EscolherImagem
                rotulo="Banner"
                dica="Topo da página da campanha. Larga, 3:1."
                formato={BANNER}
                estado={banner}
                onMudar={setBanner}
              />
            </div>
          </section>

          {oficina && oficina.items.length + oficina.saves.length > 0 && (
            <section className="flex flex-col gap-3.5 border-t border-[rgb(var(--tinta-rgb)/0.12)] pt-5">
              <div className="flex flex-col gap-1">
                <h3 className="m-0 font-cinzel text-lg leading-6 font-bold">Da sua oficina</h3>
                <span className="text-[15px] leading-5 text-muted-foreground">
                  Você tem criações deste sistema. Marque as que quer levar para esta campanha: elas
                  vão para o Homebrew, escondidas até você liberar.
                </span>
              </div>
              <EscolherDaOficina
                key={sistema}
                opcoes={oficina}
                escolhidas={daOficina}
                aoMudar={setDaOficina}
              />
            </section>
          )}

          <section className="flex flex-col gap-3.5 border-t border-[rgb(var(--tinta-rgb)/0.12)] pt-5">
            <div className="flex flex-col gap-1">
              <h3 className="m-0 font-cinzel text-lg leading-6 font-bold">Convidados</h3>
              <span className="text-[15px] leading-5 text-muted-foreground">
                Só amigos da Taberna. Os convites saem quando a campanha for criada.
              </span>
            </div>
            <div className="flex min-h-9 flex-wrap gap-2">
              {convidados.map((c) => (
                <span
                  key={c.userId}
                  className="cx-ok inline-flex h-9 items-center gap-2 rounded-[10px] border border-[rgb(var(--tinta-rgb)/0.55)] bg-papiro pr-1 pl-3"
                >
                  {c.name}
                  <button
                    type="button"
                    aria-label={`Tirar ${c.name} da lista`}
                    onClick={() => setConvidados((l) => l.filter((x) => x.userId !== c.userId))}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-muted-foreground hover:bg-[rgb(var(--tinta-rgb)/0.08)] hover:text-tinta"
                  >
                    <X aria-hidden="true" size={16} strokeWidth={1.8} />
                  </button>
                </span>
              ))}
              {convidados.length === 0 && (
                <span className="text-muted-foreground">Ninguém na lista ainda.</span>
              )}
            </div>
            <Campo id="nc-busca" rotulo="Buscar amigo">
              <Entrada
                id="nc-busca"
                type="search"
                placeholder="Nome ou nick"
                autoComplete="off"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </Campo>
            <ul className="m-0 list-none overflow-hidden rounded-[14px] border border-b-0 p-0">
              {sugestoes.map((a) => (
                <li key={a.userId} className="flex items-center gap-2.5 border-b px-3 py-2.5">
                  <Avatar nome={a.name} url={a.avatarUrl} className="size-8 text-xs" />
                  <span className="min-w-0 flex-auto leading-5 break-words">
                    {a.name} <span className="text-[15px] text-muted-foreground">@{a.nick}</span>
                  </span>
                  <Button
                    type="button"
                    size="linha"
                    aria-label={`Adicionar ${a.name}`}
                    onClick={() => setConvidados((l) => [...l, a])}
                  >
                    <UserPlus aria-hidden="true" size={15} strokeWidth={1.8} /> ADICIONAR
                  </Button>
                </li>
              ))}
              {amigos.data && sugestoes.length === 0 && (
                <li className="border-b px-3 py-3 text-[15px] text-muted-foreground">
                  {amigos.data.length === 0
                    ? 'Você ainda não tem amigos na Taberna.'
                    : 'Nenhum amigo encontrado.'}
                </li>
              )}
              {amigos.isError && !amigos.data && (
                <li className="border-b px-3 py-3 text-[15px] text-muted-foreground">
                  Não foi possível carregar os amigos. Tente de novo.
                </li>
              )}
            </ul>
          </section>

          {erroGeral && <AvisoDoFormulario tipo="erro">{erroGeral}</AvisoDoFormulario>}
        </div>

        <div className="flex flex-none justify-end gap-2.5 border-t border-[rgb(var(--tinta-rgb)/0.12)] p-6 max-lg:flex-col-reverse max-lg:p-[18px] max-lg:[&>*]:w-full">
          <Button type="button" variant="perigo" onClick={fechar} disabled={isSubmitting}>
            CANCELAR
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            <Plus aria-hidden="true" size={18} strokeWidth={1.6} />
            {isSubmitting ? 'CRIANDO…' : 'CRIAR CAMPANHA'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
