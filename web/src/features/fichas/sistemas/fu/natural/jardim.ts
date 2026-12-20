import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Atributo, DadosFu, Status } from '../dados'
import { efeitosDaSemente, sementeDoCatalogo } from './magissementes'

/**
 * O jardim do Floralist (Atlas Natural Fantasy, p. 139–140), só a parte que o motor lê: o que a
 * magissemente plantada muda nos números da ficha enquanto está enraizada. As ações (plantar, fim do
 * turno, remover) ficam em `jardimAcoes.ts`. Este arquivo não importa o motor nem as regras.
 */

/** O que a magissemente plantada soma agora (em você), com a origem para a dica. */
export interface EfeitoPassivoDoJardim {
  origem: string
  resistente: TipoDeDano[]
  imune: Status[]
  dadosMaiores: Atributo[]
}

/** A magissemente plantada e as seções preenchidas (null = jardim vazio). */
export function plantadaNoJardim(d: DadosFu) {
  const semente = sementeDoCatalogo(d.garden.planted)
  return semente ? { semente, secoes: d.garden.clock } : null
}

/** O que a magissemente plantada soma nos números, para o número exato de seções (vazio sem planta). */
export function efeitoPassivoDoJardim(d: DadosFu): EfeitoPassivoDoJardim | null {
  const plantada = plantadaNoJardim(d)
  if (!plantada) return null
  const efeitos = efeitosDaSemente(plantada.semente, plantada.secoes)
  const r: EfeitoPassivoDoJardim = {
    origem: `${plantada.semente.nome} (${plantada.secoes} seç.)`,
    resistente: efeitos.flatMap((e) => e.resistente ?? []),
    imune: efeitos.flatMap((e) => e.imune ?? []),
    dadosMaiores: efeitos.flatMap((e) => e.dadosMaiores ?? []),
  }
  return r.resistente.length || r.imune.length || r.dadosMaiores.length ? r : null
}
