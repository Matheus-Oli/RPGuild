import { Link } from 'react-router'
import { linkDaOficina, type ItemDaOficina, type ItemSalvo } from '@/lib/api/oficina'
import { sistemaETipo } from './filtros'

/** A linha abaixo do nome, com quem criou: "D&D 2024 · Armas · de Ana". */
export function Autoria({ item }: { item: ItemDaOficina | ItemSalvo }) {
  return (
    <span>
      {sistemaETipo(item)}
      {item.author && (
        <>
          {' · de '}
          <Link to={linkDaOficina(item.author.nick)} className="text-azul-escuro">
            {item.author.name}
          </Link>
        </>
      )}
      {'isReported' in item && item.isReported && ' · você denunciou'}
    </span>
  )
}
