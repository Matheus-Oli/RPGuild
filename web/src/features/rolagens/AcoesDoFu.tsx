import { Eye, Link2, RotateCw, Sparkle } from 'lucide-react'
import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Escolha } from '@/components/comum/Escolha'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { Revelado } from '@/features/fichas/sistemas/fu/EstudoRevelado'
import { dadosDaRolagem, type Rolagem, type TraitDoCheck } from '@/lib/api/rolagens'
import {
  NOME_DO_TRAIT,
  OPORTUNIDADES,
  passouNaDL,
  podeAnotarOportunidade,
  podeInvocar,
  podeInvocarBond,
} from './checkFu'
import { nomeDoCodigo } from '@/features/fichas/sistemas/fu/textos'

/** Fabula Ultima: o que a ficha tem para invocar num Check. */
export interface Invocacoes {
  fabulaPoints: number
  traits: Record<TraitDoCheck, string>
  /** Só os Bonds com força (pelo menos uma emoção). */
  bonds: { id: string; nome: string; forca: number }[]
}

/** Fabula Ultima: o que o dono da ficha faz depois de um Check, por 1 Fabula Point cada. */
export interface AcoesDoFu extends Invocacoes {
  /** Rola de novo os dados escolhidos (devolve a nova rolagem, ou null). */
  invocarTrait: (r: Rolagem, trait: TraitDoCheck, dados: number[]) => Promise<Rolagem | null>
  /** Soma a força do Bond ao total (true: deu certo). */
  invocarBond: (r: Rolagem, bond: { nome: string; forca: number }) => Promise<boolean>
  /** Critical: anota a Opportunity escolhida na rolagem (true: deu certo). */
  anotarOportunidade: (r: Rolagem, escolha: { choice: string; notes: string }) => Promise<boolean>
}

const SEM_PONTOS = 'Sem Pontos de Fabula para gastar'

/** Os botões "Invocar Trait" e "Invocar Bond" de um Check, cada um com a sua janela. */
export function BotoesDoFu({ rolagem, acoes }: { rolagem: Rolagem; acoes: AcoesDoFu }) {
  const [aberto, setAberto] = useState<'trait' | 'bond' | 'oportunidade' | 'estudo' | null>(null)
  const trait = podeInvocar(rolagem)
  const bond = podeInvocarBond(rolagem) && acoes.bonds.length > 0
  const oportunidade = podeAnotarOportunidade(rolagem)
  const estudo = rolagem.check?.study && !rolagem.check.rerolledBy ? rolagem.check.study : null
  if (!trait && !bond && !oportunidade && !estudo) return null
  const semPontos = acoes.fabulaPoints < 1
  const fechar = () => setAberto(null)
  return (
    <span className="coc-acoes" onClick={(e) => e.stopPropagation()}>
      {estudo && (
        <button
          type="button"
          className="coc-acao"
          title="Ver o que este Estudo revelou do NPC"
          onClick={() => setAberto('estudo')}
        >
          <Eye aria-hidden="true" size={14} strokeWidth={2} /> O que descobri
        </button>
      )}
      {trait && (
        <button
          type="button"
          className="coc-acao"
          disabled={semPontos}
          title={
            semPontos ? SEM_PONTOS : 'Rolar de novo um ou os dois dados, por 1 Ponto de Fabula'
          }
          onClick={() => setAberto('trait')}
        >
          <RotateCw aria-hidden="true" size={14} strokeWidth={2} /> Invocar Traço
        </button>
      )}
      {bond && (
        <button
          type="button"
          className="coc-acao"
          disabled={semPontos}
          title={semPontos ? SEM_PONTOS : 'Somar a força de um Laço, por 1 Ponto de Fabula'}
          onClick={() => setAberto('bond')}
        >
          <Link2 aria-hidden="true" size={14} strokeWidth={2} /> Invocar Laço
        </button>
      )}
      {oportunidade && (
        <button
          type="button"
          className="coc-acao"
          title="Escolher a oportunidade do sucesso crítico e anotar na rolagem"
          onClick={() => setAberto('oportunidade')}
        >
          <Sparkle aria-hidden="true" size={14} strokeWidth={2} />{' '}
          {rolagem.check?.opportunity ? 'Trocar oportunidade' : 'Oportunidade'}
        </button>
      )}
      {/* Montadas só quando abrem: cada abertura começa com a sugestão desta rolagem. */}
      {aberto === 'trait' && <ModalTrait rolagem={rolagem} acoes={acoes} onFechar={fechar} />}
      {aberto === 'bond' && <ModalBond rolagem={rolagem} acoes={acoes} onFechar={fechar} />}
      {aberto === 'estudo' && estudo && (
        <Modal aberto onFechar={fechar} rotuloId="fu-estudo-t" className="max-w-[480px]">
          <AreaDeRolagem>
            <div className="flex flex-col gap-3.5 p-7 max-lg:p-5">
              <h2 id="fu-estudo-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
                O que descobri: {estudo.name}
              </h2>
              <Revelado campanhaId={rolagem.campaignId} rolagemId={rolagem.id} />
              <div className="mt-2 flex justify-end">
                <Button type="button" onClick={fechar}>
                  FECHAR
                </Button>
              </div>
            </div>
          </AreaDeRolagem>
        </Modal>
      )}
      {aberto === 'oportunidade' && (
        <ModalOportunidade rolagem={rolagem} acoes={acoes} onFechar={fechar} />
      )}
    </span>
  )
}

const TRAITS = Object.keys(NOME_DO_TRAIT) as TraitDoCheck[]
/** Os Traits que esta ficha tem para escolher: o quarto só existe no Villain. */
const traitsDa = (acoes: AcoesDoFu) =>
  TRAITS.filter((t) => t !== 'extra' || acoes.traits.extra.trim())

const textoDosPontos = (n: number) =>
  `Custa 1 Ponto de Fabula. Você tem ${n}${n === 1 ? ', o último' : ''}.`

function ModalTrait({
  rolagem,
  acoes,
  onFechar,
}: {
  rolagem: Rolagem
  acoes: AcoesDoFu
  onFechar: () => void
}) {
  const valores = dadosDaRolagem(rolagem)
  const atributos = rolagem.check?.attributes ?? []
  const [trait, setTrait] = useState<TraitDoCheck>(
    () => traitsDa(acoes).find((t) => acoes.traits[t].trim()) ?? 'identity',
  )
  // Sugestão: o menor dos dois dados.
  const [dados, setDados] = useState<number[]>(() => [
    (valores[1]?.value ?? 0) < (valores[0]?.value ?? 0) ? 1 : 0,
  ])
  const alternar = (i: number) =>
    setDados((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i].sort()))
  const texto = acoes.traits[trait].trim()
  return (
    <Modal aberto onFechar={onFechar} rotuloId="fu-trait-t" className="max-w-[480px]">
      <AreaDeRolagem>
        <form
          className="flex flex-col gap-3.5 p-7 max-lg:p-5"
          onSubmit={(e) => {
            e.preventDefault()
            if (!dados.length) return
            // A janela fecha logo: os dados caem na tela e o resultado aparece no alerta.
            onFechar()
            void acoes.invocarTrait(rolagem, trait, dados)
          }}
        >
          <h2 id="fu-trait-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Invocar Traço
          </h2>
          <p className="m-0 text-muted-foreground">
            Conte como o Traço ajuda o personagem agora e role de novo um ou os dois dados. O
            resultado novo substitui o antigo. {textoDosPontos(acoes.fabulaPoints)}
          </p>
          <span className="text-muted-foreground">Traço</span>
          <Escolha
            rotulo="Traço"
            opcoes={traitsDa(acoes).map((t) => ({ valor: t, rotulo: NOME_DO_TRAIT[t] }))}
            valor={trait}
            formato="botoes"
            aoMudar={(v) => setTrait(v as TraitDoCheck)}
          />
          <p className="m-0">{texto ? `“${texto}”` : 'Este Traço está vazio na ficha.'}</p>
          <span className="text-muted-foreground">Dados para rolar de novo</span>
          <div className="esc-botoes" role="group" aria-label="Dados para rolar de novo">
            {valores.map((d, i) => (
              <button
                key={i}
                type="button"
                className="esc-botao num"
                aria-pressed={dados.includes(i)}
                onClick={() => alternar(i)}
              >
                {nomeDoCodigo(atributos[i] ?? '')} d{d.lados}: tirou {d.value}
              </button>
            ))}
          </div>
          <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" onClick={onFechar}>
              CANCELAR
            </Button>
            <Button type="submit" disabled={!dados.length}>
              ROLAR DE NOVO
            </Button>
          </div>
        </form>
      </AreaDeRolagem>
    </Modal>
  )
}

function ModalBond({
  rolagem,
  acoes,
  onFechar,
}: {
  rolagem: Rolagem
  acoes: AcoesDoFu
  onFechar: () => void
}) {
  const [bondId, setBondId] = useState(
    () => [...acoes.bonds].sort((a, b) => b.forca - a.forca)[0]?.id ?? '',
  )
  const [enviando, setEnviando] = useState(false)
  const bond = acoes.bonds.find((b) => b.id === bondId)
  const [a, b] = dadosDaRolagem(rolagem).map((d) => d.value)
  const total = (rolagem.total ?? 0) + (bond?.forca ?? 0)
  const dl = rolagem.check?.dl
  const confirmar = async () => {
    if (!bond || enviando) return
    setEnviando(true)
    if (await acoes.invocarBond(rolagem, bond)) onFechar()
    else setEnviando(false)
  }
  return (
    <Modal aberto onFechar={onFechar} rotuloId="fu-bond-t" className="max-w-[480px]">
      <AreaDeRolagem>
        <form
          className="flex flex-col gap-3.5 p-7 max-lg:p-5"
          onSubmit={(e) => {
            e.preventDefault()
            void confirmar()
          }}
        >
          <h2 id="fu-bond-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Invocar Laço
          </h2>
          <p className="m-0 text-muted-foreground">
            Conte como o laço move o personagem e some a força dele ao resultado, uma vez por teste.{' '}
            {textoDosPontos(acoes.fabulaPoints)}
          </p>
          <Escolha
            rotulo="Laço"
            opcoes={acoes.bonds.map((x) => ({
              valor: x.id,
              rotulo: `${x.nome || 'Sem nome'} +${x.forca}`,
            }))}
            valor={bondId}
            formato="botoes"
            aoMudar={setBondId}
          />
          <p className="m-0" role="status">
            Fica <b className="num">{total}</b>
            {dl != null && (
              <>
                {' '}
                contra ND <b className="num">{dl}</b>:{' '}
                {passouNaDL(a, b, total, dl) ? (
                  <b className="nv-sucesso">passa</b>
                ) : (
                  <b className="nv-fracasso">ainda não passa</b>
                )}
              </>
            )}
            .
          </p>
          <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" onClick={onFechar} disabled={enviando}>
              CANCELAR
            </Button>
            <Button type="submit" disabled={!bond || enviando}>
              {enviando ? 'SOMANDO…' : `SOMAR +${bond?.forca ?? ''}`}
            </Button>
          </div>
        </form>
      </AreaDeRolagem>
    </Modal>
  )
}

function ModalOportunidade({
  rolagem,
  acoes,
  onFechar,
}: {
  rolagem: Rolagem
  acoes: AcoesDoFu
  onFechar: () => void
}) {
  const atual = rolagem.check?.opportunity
  const [escolha, setEscolha] = useState(atual?.choice ?? '')
  const [nota, setNota] = useState(atual?.notes ?? '')
  const [enviando, setEnviando] = useState(false)
  const falta = !escolha || (escolha === 'other' && !nota.trim())
  const confirmar = async () => {
    if (falta || enviando) return
    setEnviando(true)
    if (await acoes.anotarOportunidade(rolagem, { choice: escolha, notes: nota })) onFechar()
    else setEnviando(false)
  }
  const resumo = OPORTUNIDADES.find((o) => o.id === escolha)?.resumo
  return (
    <Modal aberto onFechar={onFechar} rotuloId="fu-oport-t" className="max-w-[560px]">
      <AreaDeRolagem>
        <form
          className="flex flex-col gap-3.5 p-7 max-lg:p-5"
          onSubmit={(e) => {
            e.preventDefault()
            void confirmar()
          }}
        >
          <h2 id="fu-oport-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Oportunidade
          </h2>
          <p className="m-0 text-muted-foreground">
            O sucesso crítico dá uma oportunidade: escolha uma da lista ou combine outra reviravolta
            com o mestre. Ela fica anotada na rolagem, e todos veem no histórico. O mestre dá a
            palavra final.
          </p>
          <Escolha
            rotulo="Oportunidade"
            opcoes={OPORTUNIDADES.map((o) => ({ valor: o.id, rotulo: o.nome }))}
            valor={escolha}
            formato="botoes"
            aoMudar={setEscolha}
          />
          {resumo && <p className="m-0">{resumo}</p>}
          <label className="flex flex-col gap-1.5">
            <span className="text-muted-foreground">
              {escolha === 'other' ? 'Qual reviravolta' : 'Detalhe (opcional)'}
            </span>
            <input
              className="ed"
              maxLength={200}
              value={nota}
              placeholder="Ex.: o inimigo fica lento"
              onChange={(e) => setNota(e.target.value)}
            />
          </label>
          <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" onClick={onFechar} disabled={enviando}>
              CANCELAR
            </Button>
            <Button type="submit" disabled={falta || enviando}>
              {enviando ? 'ANOTANDO…' : 'ANOTAR'}
            </Button>
          </div>
        </form>
      </AreaDeRolagem>
    </Modal>
  )
}
