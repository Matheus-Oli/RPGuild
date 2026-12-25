import type { Tour } from '../tipos'

/** Tour do próprio perfil. */
export const tourDoPerfil: Tour = {
  id: 'profile',
  version: 1,
  steps: [
    {
      alvo: 'perfil-cartao',
      titulo: 'Seu perfil',
      texto:
        'É assim que as outras pessoas veem você. Em Editar, mude a foto e o que aparece aqui.',
      alto: true,
    },
    {
      alvo: 'perfil-bandejas',
      titulo: 'Bandejas',
      texto: 'Escolha a bandeja em que os seus dados caem.',
    },
    {
      alvo: 'perfil-dados',
      titulo: 'Seus dados',
      texto:
        'Escolha um dado pronto ou crie o seu. Você pode guardar até 12 e trocar quando quiser; quem joga com você vê o dado escolhido.',
    },
    {
      alvo: 'perfil-rolagens',
      titulo: 'Estatísticas de rolagem',
      texto:
        'Quantas vezes você já rolou, com os críticos e as falhas críticas, no total e em cada sistema.',
    },
    {
      alvo: 'perfil-oficina',
      titulo: 'Oficina',
      texto:
        'Crie armas, magias, classes e mais, fora das campanhas. Você escolhe se cada criação é pública ou se só abre por link.',
    },
    {
      alvo: 'perfil-convite',
      titulo: 'Convite de amizade',
      texto: 'Mande este link para alguém virar seu amigo no site.',
    },
    {
      alvo: 'perfil-preferencias',
      titulo: 'Preferências',
      texto:
        'Avisos de mensagem, som dos dados, modo escuro e o botão do tour. Valem só neste navegador.',
    },
  ],
}
