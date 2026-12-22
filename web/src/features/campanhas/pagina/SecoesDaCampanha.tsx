import { AvisoDoFormulario } from '@/components/comum/Campos'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { ConfiguracoesDoMapa } from './ConfiguracoesDoMapa'
import { LinhaDeChave } from './LinhaDeRegra'
import { alternarRegra, regraLigada, secoesOpcionais } from './regrasDaCampanha'
import { useSalvarOpcoes } from './useSalvarOpcoes'

/** SEÇÕES (só o mestre): o que aparece no menu da campanha. Desligar só esconde; nada se perde. */
export function SecoesDaCampanha({ detalhe }: { detalhe: DetalheDaCampanha }) {
  const { salvar, salvando, erro } = useSalvarOpcoes(detalhe)
  return (
    <>
      <ConfiguracoesDoMapa campanhaId={detalhe.id} />
      <div className="cartao cf-grupo">
        {secoesOpcionais(detalhe.system.slug).map((s) => (
          <LinhaDeChave
            key={s.chave}
            rotulo={s.rotulo}
            resumo={s.resumo}
            dica={s.dica}
            ligada={regraLigada(s, detalhe.ruleOptions)}
            ocupado={salvando}
            onAlternar={() => void salvar(alternarRegra(s.chave, detalhe.ruleOptions))}
          />
        ))}
        {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
      </div>
    </>
  )
}
