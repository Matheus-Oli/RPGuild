import { Link } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { Pagina } from '@/components/comum/Pagina'
import { Button } from '@/components/ui/button'

export function NaoEncontrada() {
  return (
    <Pagina>
      <EstadoVazio
        titulo="Página não encontrada"
        texto="Esse caminho não leva a lugar nenhum. Volte para o Início e escolha outra trilha."
        acoes={
          <Button asChild>
            <Link to="/">VOLTAR AO INÍCIO</Link>
          </Button>
        }
      />
    </Pagina>
  )
}
