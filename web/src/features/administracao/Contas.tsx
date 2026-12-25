import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import { Entrada } from '@/components/comum/Campos'
import { Pilulas } from '@/features/fichas/componentes/campos'
import { useContas, type Conta } from '@/lib/api/administracao'
import { diaEHora, quandoFoi } from '@/lib/datas'
import { LinhaQueAbre, Lista } from './Lista'
import { ModalDaConta } from './ModalDaConta'

const ESPERA_DA_BUSCA_MS = 300

const situacaoDa = (c: Conta) => {
  if (c.block) return c.block.until ? `Suspensa até ${diaEHora(c.block.until)}` : 'Banida'
  if (c.isAdmin) return 'Administração'
  return c.lastSeenAt ? `Entrou ${quandoFoi(c.lastSeenAt)}` : 'Sem acesso recente'
}

/** As contas do site: procurar, suspender e banir. */
export function Contas() {
  const [texto, setTexto] = useState('')
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<'todas' | 'bloqueadas'>('todas')
  const [aberta, setAberta] = useState<Conta | null>(null)
  const contas = useContas(busca, filtro === 'bloqueadas')
  const lista = contas.data?.pages.flatMap((p) => p.items) ?? []

  useEffect(() => {
    const t = window.setTimeout(() => setBusca(texto.trim()), ESPERA_DA_BUSCA_MS)
    return () => window.clearTimeout(t)
  }, [texto])

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-[420px]">
          <Search
            aria-hidden="true"
            size={17}
            strokeWidth={1.8}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
          />
          <Entrada
            type="search"
            aria-label="Procurar conta"
            placeholder="Nome, nick ou e-mail"
            className="pl-10"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </div>
        <Pilulas
          rotulo="Quais contas"
          opcoes={[
            { id: 'todas', rotulo: 'Todas' },
            { id: 'bloqueadas', rotulo: 'Suspensas e banidas' },
          ]}
          valor={filtro}
          aoMudar={setFiltro}
        />
      </div>
      <Lista
        consulta={contas}
        vazia={
          lista.length
            ? null
            : busca
              ? 'Nenhuma conta com esse nome, nick ou e-mail.'
              : filtro === 'bloqueadas'
                ? 'Nenhuma conta suspensa ou banida.'
                : 'Nenhuma conta ainda.'
        }
      >
        {lista.map((c) => (
          <LinhaQueAbre
            key={c.id}
            antes={<Avatar nome={c.name} url={c.avatarUrl} />}
            nome={c.name}
            detalhe={`@${c.nick} · ${c.email}`}
            lado={situacaoDa(c)}
            aoAbrir={() => setAberta(c)}
          />
        ))}
      </Lista>
      {aberta && <ModalDaConta conta={aberta} onFechar={() => setAberta(null)} />}
    </>
  )
}
