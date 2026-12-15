import { useEffect, type ReactNode } from 'react'
import { reduzMovimento } from '@/lib/movimento'
import { BandejaDeDados } from './BandejaDeDados'
import { CarrosselDeCampanhas } from './CarrosselDeCampanhas'
import { Hero } from './Hero'
import { LivroDaMesa } from './LivroDaMesa'
import { Secao } from './Secao'

/** Ícones das listas, desenhados no protótipo. */
function Icone({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

/** As imagens das seções sobem e descem um pouco com a rolagem. */
function useParallax() {
  useEffect(() => {
    if (reduzMovimento()) return
    let fila = 0
    const aplicar = () => {
      if (fila) return
      fila = requestAnimationFrame(() => {
        fila = 0
        const vh = window.innerHeight || 800
        const forca = window.matchMedia('(min-width: 768px)').matches ? -36 : -18
        document.querySelectorAll<HTMLElement>('[data-par]').forEach((el) => {
          const r = el.getBoundingClientRect()
          const d = (r.top + r.height / 2 - vh / 2) / vh
          el.style.translate = `0 ${(Math.max(-1, Math.min(1, d)) * forca).toFixed(1)}px`
        })
      })
    }
    document.addEventListener('scroll', aplicar, { passive: true, capture: true })
    window.addEventListener('resize', aplicar)
    aplicar()
    return () => {
      document.removeEventListener('scroll', aplicar, { capture: true })
      window.removeEventListener('resize', aplicar)
      cancelAnimationFrame(fila)
    }
  }, [])
}

export function InicioPage() {
  useParallax()

  return (
    <main>
      <Hero />

      <Secao
        id="campanhas"
        numero="I"
        rotulo="Campanhas"
        titulo="Uma página para cada campanha"
        texto="Quem cria a campanha é o mestre. Convide os amigos da Taberna, escolha capa e banner, e tenha jogadores, fichas, sessões e documentos numa página só."
        itens={[
          {
            icone: (
              <Icone>
                <path d="M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4z" />
              </Icone>
            ),
            texto: 'O mestre cria e conduz',
          },
          {
            icone: (
              <Icone>
                <circle cx="9" cy="8" r="3.2" />
                <path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5" />
                <path d="M16 5.2a3 3 0 0 1 0 5.6M18 14c1.6.6 2.6 2.4 3 5" />
              </Icone>
            ),
            texto: 'Jogadores chegam pela Taberna',
          },
          {
            icone: (
              <Icone>
                <rect x="3" y="4" width="18" height="16" rx="3" />
                <circle cx="9" cy="10" r="1.8" />
                <path d="m21 16-5-5-9 9" />
              </Icone>
            ),
            texto: 'Capa, sinopse e sistema',
          },
        ]}
        cta={{ texto: 'VER CAMPANHAS', aba: '/campanhas' }}
        visual={<CarrosselDeCampanhas />}
      />

      <Secao
        id="fichas"
        numero="II"
        rotulo="Fichas"
        titulo="Fichas que fazem as contas"
        texto="Fichas no formato do sistema da sua mesa com criação passo a passo, atributos, perícias, recursos e inventário calculados na hora. O mestre acompanha tudo em tempo real."
        itens={[
          {
            icone: (
              <Icone>
                <path d="M9 6h11M9 12h11M9 18h11" />
                <path d="M4 6h.01M4 12h.01M4 18h.01" strokeWidth="3" />
              </Icone>
            ),
            texto: 'Criação passo a passo',
          },
          {
            icone: (
              <Icone>
                <rect x="5" y="3" width="14" height="18" rx="3" />
                <path
                  d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"
                  strokeWidth="2.2"
                />
              </Icone>
            ),
            texto: 'Cálculos automáticos',
          },
          {
            icone: (
              <Icone>
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
              </Icone>
            ),
            texto: 'O mestre acompanha ao vivo',
          },
        ]}
        cta={{ texto: 'ABRIR UMA CAMPANHA', aba: '/campanhas' }}
        invertida
        separador
        visual={
          <div className="vis-in flex justify-center">
            <img
              src="/img/inicio/fichas.webp"
              alt="Fichas de diferentes sistemas de RPG espalhadas"
              loading="lazy"
              className="block h-auto w-full max-w-[360px] md:max-w-[540px]"
            />
          </div>
        }
      />

      <Secao
        id="rolagens"
        numero="III"
        rotulo="Rolagens"
        titulo="Dados que ninguém contesta"
        texto="Clique num atributo ou perícia da ficha e os dados rolam na tela, já com os modificadores. O resultado é sorteado no servidor e fica no histórico por 7 dias, sem que ninguém possa editar."
        itens={[
          {
            icone: (
              <Icone>
                <path d="M12 2 21 7v10l-9 5-9-5V7z" />
                <path d="M12 2v20M3 7l9 5 9-5" />
              </Icone>
            ),
            texto: 'Dados 3D na tela',
          },
          {
            icone: (
              <Icone>
                <path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z" />
                <path d="m8.5 12 2.5 2.5 4.5-5" />
              </Icone>
            ),
            texto: 'Sorteio feito no servidor',
          },
          {
            icone: (
              <Icone>
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5M12 7v5l3 2" />
              </Icone>
            ),
            texto: 'Histórico dos últimos 7 dias',
          },
        ]}
        cta={{ texto: 'ABRIR UMA CAMPANHA', aba: '/campanhas' }}
        separador
        visual={<BandejaDeDados />}
      />

      <Secao
        id="documentos"
        numero="IV"
        rotulo="Documentos"
        titulo="A lore da mesa, guardada"
        texto="Pastas, diários e anotações com editor de texto. Deixe privado ou público para a mesa. O mestre vê tudo; os jogadores veem o que é deles e o que foi compartilhado. Ideal para consultar durante a sessão."
        itens={[
          {
            icone: (
              <Icone>
                <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              </Icone>
            ),
            texto: 'Pastas e diários',
          },
          {
            icone: (
              <Icone>
                <rect x="4" y="10" width="16" height="11" rx="3" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
              </Icone>
            ),
            texto: 'Privado ou aberto à mesa',
          },
          {
            icone: (
              <Icone>
                <path d="M20 4c-6 0-11 4-12 11l-3 5" />
                <path d="M8 15c4 0 8-2 10-7" />
              </Icone>
            ),
            texto: 'Editor de texto completo',
          },
        ]}
        cta={{ texto: 'ABRIR UMA CAMPANHA', aba: '/campanhas' }}
        invertida
        separador
        visual={<LivroDaMesa />}
      />

      <Secao
        id="agenda"
        numero="V"
        rotulo="Agenda"
        titulo="Todo mundo sabe quando é a próxima sessão"
        texto="O mestre marca a sessão e escolhe quem vai. Cada um responde vou, não vou ou talvez. Lembrete por e-mail 24h e 1h antes, e aviso se o horário bater com outra mesa."
        itens={[
          {
            icone: (
              <Icone>
                <rect x="3" y="5" width="18" height="16" rx="3" />
                <path d="M3 10h18M8 3v4M16 3v4" />
              </Icone>
            ),
            texto: 'Calendário mensal das suas mesas',
          },
          {
            icone: (
              <Icone>
                <circle cx="12" cy="12" r="9" />
                <path d="m8 12 3 3 5-6" />
              </Icone>
            ),
            texto: 'Marcadores de disponibilidade',
          },
          {
            icone: (
              <Icone>
                <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" />
                <path d="M10 20a2 2 0 0 0 4 0" />
              </Icone>
            ),
            texto: 'Lembretes antes das sessões',
          },
        ]}
        cta={{ texto: 'ABRIR AGENDA', aba: '/agenda' }}
        separador
        visual={
          <>
            <div className="vis-in flex justify-center">
              <img
                className="ag-cel block h-auto w-full max-w-[300px] md:max-w-[380px]"
                src="/img/inicio/agenda-celular.webp"
                alt="Tela da Agenda num celular, com o calendário do mês"
                loading="lazy"
              />
            </div>
            <div
              className="ac-ticket bottom-[18%] left-0 [--s:.82] md:bottom-[-7%] md:left-[-10px] md:[--s:1]"
              aria-hidden="true"
            >
              <div className="ac-t-data">
                <span>SÁB</span>
                <b>29</b>
                <span>NOV</span>
              </div>
              <div className="ac-t-info">
                <b>Sessão 12 · A cripta</b>
                <span>20h · 3 vão · 1 talvez</span>
              </div>
            </div>
          </>
        }
      />

      <Secao
        id="taberna"
        numero="VI"
        rotulo="Taberna"
        titulo="Seus amigos, prontos para a próxima mesa"
        texto="Adicione os amigos pelo nick ou e-mail e crie novos laços. Só quem está na sua Taberna pode ser convidado para as suas campanhas."
        itens={[
          {
            icone: (
              <Icone>
                <circle cx="12" cy="12" r="3.5" />
                <path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.4 6.8" />
              </Icone>
            ),
            texto: 'Adicione pelo nick ou e-mail',
          },
          {
            icone: (
              <Icone>
                <path d="m11 17 2 2a1.4 1.4 0 0 0 2-2" />
                <path d="m14 14 2.5 2.5a1.4 1.4 0 0 0 2-2L15 11l-3 1-2-2 3-3 4 1 4 4" />
                <path d="M3 11l4-4 4 1M5 13l3 3" />
              </Icone>
            ),
            texto: 'Aceite ou recuse pedidos',
          },
          {
            icone: (
              <Icone>
                <rect x="3" y="5" width="18" height="14" rx="3" />
                <path d="m3 8 9 6 9-6" />
              </Icone>
            ),
            texto: 'Convide para campanhas',
          },
        ]}
        cta={{ texto: 'IR PARA A TABERNA', aba: '/taberna' }}
        invertida
        separador
        visual={
          <>
            <div className="vis-in flex justify-center">
              <img
                src="/img/inicio/taberna-monitor.webp"
                alt="Tela da Taberna num monitor, com pedidos de amizade e a lista de amigos"
                loading="lazy"
                className="block h-auto w-full max-w-[360px] md:max-w-[540px]"
              />
            </div>
            <div
              className="ac-amigos right-0 bottom-[-6px] [--s:.8] md:right-[155px] md:bottom-10 md:[--s:1]"
              aria-hidden="true"
            >
              <div className="ac-avs">
                <span className="ac-av" style={{ background: '#c8b89b' }}>
                  TH
                </span>
                <span className="ac-av" style={{ background: '#d9c7a3' }}>
                  MU
                </span>
                <span className="ac-av" style={{ background: '#b9a27f' }}>
                  KA
                </span>
                <span className="ac-av" style={{ background: '#cdbb98' }}>
                  SE
                </span>
              </div>
              <span className="ac-selo">+2 pedidos</span>
            </div>
          </>
        }
      />
    </main>
  )
}
