import { Link2, RotateCw } from 'lucide-react'
import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Escolha } from '@/components/comum/Escolha'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { dadosDaRolagem, type Rolagem, type TraitDoCheck } from '@/lib/api/rolagens'
import { NOME_DO_TRAIT, passouNaDL, podeInvocar, podeInvocarBond } from './checkFu'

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
}

const SEM_PONTOS = 'Sem Fabula Points para gastar'

/** Os botões "Invocar Trait" e "Invocar Bond" de um Check, cada um com a sua janela. */
export function BotoesDoFu({ rolagem, acoes }: { rolagem: Rolagem; acoes: AcoesDoFu }) {
  const [aberto, setAberto] = useState<'trait' | 'bond' | null>(null)
  const trait = podeInvocar(rolagem)
  const bond = podeInvocarBond(rolagem) && acoes.bonds.length > 0
  if (!trait && !bond) return null
  const semPontos = acoes.fabulaPoints < 1
  const fechar = () => setAberto(null)
  return (
    <span className="coc-acoes" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="coc-acao"
        disabled={semPontos}
        title={semPontos ? SEM_PONTOS : 'Rolar de novo um ou os dois dados, por 1 Fabula Point'}
        onClick={() => setAberto('trait')}
      >
        <RotateCw aria-hidden="true" size={14} strokeWidth={2} /> Invocar Trait
      </button>
      {bond && (
        <button
          type="button"
          className="coc-acao"
          disabled={semPontos}
          title={semPontos ? SEM_PONTOS : 'Somar a força de um Bond, por 1 Fabula Point'}
          onClick={() => setAberto('bond')}
        >
          <Link2 aria-hidden="true" size={14} strokeWidth={2} /> Invocar Bond
        </button>
      )}
      {/* Montadas só quando abrem: cada abertura começa com a sugestão desta rolagem. */}
      {aberto === 'trait' && <ModalTrait rolagem={rolagem} acoes={acoes} onFechar={fechar} />}
      {aberto === 'bond' && <ModalBond rolagem={rolagem} acoes={acoes} onFechar={fechar} />}
    </span>
  )
}

const TRAITS = Object.keys(NOME_DO_TRAIT) as TraitDoCheck[]

const textoDosPontos = (n: number) =>
  `Custa 1 Fabula Point. Você tem ${n}${n === 1 ? ', o último' : ''}.`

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
    () => TRAITS.find((t) => acoes.traits[t].trim()) ?? 'identity',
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
            Invocar Trait
          </h2>
          <p className="m-0 text-muted-foreground">
            Conte como o Trait ajuda o personagem agora e role de novo um ou os dois dados. O
            resultado novo substitui o antigo. {textoDosPontos(acoes.fabulaPoints)}
          </p>
          <span className="text-muted-foreground">Trait</span>
          <Escolha
            rotulo="Trait"
            opcoes={TRAITS.map((t) => ({ valor: t, rotulo: NOME_DO_TRAIT[t] }))}
            valor={trait}
            formato="botoes"
            aoMudar={(v) => setTrait(v as TraitDoCheck)}
          />
          <p className="m-0">{texto ? `“${texto}”` : 'Este Trait está vazio na ficha.'}</p>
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
                {atributos[i]?.toUpperCase()} d{d.lados}: tirou {d.value}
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
            Invocar Bond
          </h2>
          <p className="m-0 text-muted-foreground">
            Conte como o laço move o personagem e some a força dele ao resultado, uma vez por Check.{' '}
            {textoDosPontos(acoes.fabulaPoints)}
          </p>
          <Escolha
            rotulo="Bond"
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
                contra DL <b className="num">{dl}</b>:{' '}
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
