import { Download } from 'lucide-react'
import { useState } from 'react'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { abrirInstalacao, useInstalarApp } from '@/lib/instalarApp'

const PASSOS = {
  iphone: [
    'Toque em Compartilhar, o quadrado com a seta para cima. No iPhone mais novo, ele fica dentro do botão com três pontinhos.',
    'Escolha "Adicionar à Tela de Início".',
    'Deixe ligada a opção de abrir como app, se ela aparecer, e toque em Adicionar.',
  ],
  android: [
    'Abra o menu do navegador, o botão com três pontinhos ou três risquinhos.',
    'Escolha "Adicionar à tela inicial" ou "Instalar app".',
    'Confirme em Instalar.',
  ],
}

const DEPOIS = {
  iphone: 'Na primeira vez que abrir pelo ícone, entre na sua conta de novo.',
  android:
    'Se o RPGuild já está na sua tela inicial, é só abrir por lá. Se a opção não aparecer, abra o site no Chrome.',
}

/** No celular, instala o site como aplicativo. Some no computador e quando o site já está aberto como app. */
export function BaixarApp() {
  const { aparelho, instalado } = useInstalarApp()
  const [ensinando, setEnsinando] = useState(false)
  if (!aparelho || instalado) return null

  const baixar = async () => {
    const abriu = await abrirInstalacao().catch(() => false)
    if (!abriu) setEnsinando(true)
  }

  return (
    <section
      aria-labelledby="pf-app"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[18px] border bg-papiro p-5"
    >
      <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-1">
        <h2 id="pf-app" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          RPGuild no celular
        </h2>
        <p className="m-0 leading-[22px] text-muted-foreground">
          Fica na tela inicial e abre em tela cheia, como um aplicativo.
        </p>
      </div>
      <Button type="button" className="max-sm:w-full" onClick={() => void baixar()}>
        <Download aria-hidden="true" size={17} strokeWidth={1.8} /> BAIXAR
      </Button>

      <Modal aberto={ensinando} onFechar={() => setEnsinando(false)} rotuloId="pf-app-como" folha>
        <div className="flex flex-col gap-4 overflow-y-auto p-6">
          <h2 id="pf-app-como" className="m-0 pr-10 font-cinzel text-[21px] leading-7 font-bold">
            Como baixar
          </h2>
          <FecharModal onClick={() => setEnsinando(false)} />
          <ol className="m-0 flex list-decimal flex-col gap-3 pl-5 leading-6">
            {PASSOS[aparelho].map((passo) => (
              <li key={passo}>{passo}</li>
            ))}
          </ol>
          <p className="m-0 leading-[22px] text-muted-foreground">{DEPOIS[aparelho]}</p>
          <Button type="button" onClick={() => setEnsinando(false)}>
            ENTENDI
          </Button>
        </div>
      </Modal>
    </section>
  )
}
