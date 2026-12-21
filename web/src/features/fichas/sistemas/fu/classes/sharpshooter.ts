import type { ClasseFu } from './tipos'

export const sharpshooter: ClasseFu = {
  id: 'sharpshooter',
  nome: 'Atirador',
  pagina: 184,
  frase: 'Resolve as ameaças de longe, com arco, arma de fogo ou o que tiver à mão.',
  beneficios: { hp: 5, martial: ['ranged', 'shields'] },
  skills: [
    {
      id: 'barrage',
      nome: 'Barragem',
      maximo: 1,
      resumo:
        'Num ataque à distância, gasta 10 PM para dar multi (2) ao ataque, ou +1 no multi que ele já tem (até multi 3).',
    },
    {
      id: 'crossfire',
      nome: 'Fogo Cruzado',
      maximo: 1,
      resumo:
        'Com uma arma à distância equipada, quando alguém que você vê faz um ataque à distância, gasta 5 + o resultado do teste de Precisão dele em PM para o ataque errar todos os alvos. Não vale contra sucesso crítico.',
    },
    {
      id: 'hawkeye',
      nome: 'Olhos de Águia',
      maximo: 5,
      resumo:
        'Ao fazer Guarda sem cobrir ninguém, escolhe: o próximo ataque à distância na cena causa NP × 3 de dano a mais, ou faz agora um ataque livre com arco ou arma de fogo (RA conta como 0 no dano).',
    },
    {
      id: 'ranged-weapon-mastery',
      nome: 'Maestria com Armas à Distância',
      maximo: 4,
      resumo: '+NP nos testes de Precisão à distância.',
    },
    {
      id: 'warning-shot',
      nome: 'Tiro de Aviso',
      maximo: 4,
      resumo:
        'Depois de acertar um ataque à distância, pode não causar dano e escolher: cada alvo fica abalado, ou fica lento, ou perde NP × 10 PM.',
    },
  ],
}
