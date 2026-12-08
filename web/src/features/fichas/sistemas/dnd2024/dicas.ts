/** Textos dos "i" da ficha de D&D 2024, para quem nunca jogou. */
export const DICAS = {
  // cards
  recursos:
    'Contadores de classe, espécie, talento e item (usos de Fúria, Inspiração de Bardo, cargas de varinha). Clique numa bolinha para gastar ou recuperar um uso. O descanso curto e o longo, no cabeçalho, devolvem os que a regra manda.',
  atributos:
    'Os seis atributos medem o que o personagem consegue fazer. O número grande é o modificador, que entra nas rolagens; o pequeno é o valor (normalmente de 1 a 20).',
  pv: 'PV: quanto dano o personagem aguenta. Em 0 ele cai e faz testes contra a morte. PV temporários absorvem dano primeiro e não somam com a cura. Dados de vida (DV) são gastos no descanso curto para recuperar PV.',
  combate:
    'Números usados em toda luta. Iniciativa decide a ordem dos turnos. Inspiração heroica, quando ativa, deixa você rolar de novo um dado e ficar com o novo resultado.',
  condicoes:
    'Condições são efeitos temporários, como Caído ou Envenenado. Marque as ativas para lembrar delas (a ficha não muda as rolagens sozinha). Resistência corta o dano pela metade, vulnerabilidade dobra e imunidade anula.',
  sentidos:
    'Valores passivos são o resultado sem rolar (10 + bônus). O mestre usa para saber se você nota algo sem pedir teste. Visão no escuro: enxerga no escuro como se fosse penumbra, até essa distância.',
  salvaguardas:
    'Salvaguarda é o teste para resistir a um perigo: veneno, explosão, magia. Rola d20 + modificador do atributo, e soma o bônus de proficiência se estiver marcada.',
  pericias:
    'Perícias são habilidades específicas, cada uma ligada a um atributo. Proficiente: o personagem é treinado e soma o bônus de proficiência. Especialista: domina a perícia e soma o dobro.',
  acoes:
    'No turno você tem 1 ação, movimento, 1 ação bônus (se algo permitir) e 1 reação até o próximo turno. Acerto: d20 + bônus contra a CA do alvo. Dano: rola quando acerta. Um 20 natural é crítico e dobra os dados de dano.',
  proficiencias:
    'O que o personagem sabe usar sem penalidade: armaduras, armas, ferramentas e idiomas. Testes com ferramentas em que ele é proficiente somam o bônus de proficiência.',
  magias:
    'Espaços de magia são gastos para conjurar e voltam no descanso longo. Preparadas são as que você pode usar hoje. Truques não gastam espaço.',
  inventario:
    'Carga: peso total carregado; acima do limite o personagem fica lento. Sintonização: alguns itens mágicos só funcionam depois de um vínculo feito num descanso curto; no máximo 3 ao mesmo tempo.',
  moedas:
    'PC é peça de cobre, PP de prata e PO de ouro (10 PC = 1 PP, 10 PP = 1 PO). Electro e platina são raras e só aparecem se você quiser.',
  caracteristicas:
    'Habilidades que vêm da classe, da espécie, do antecedente e dos talentos. Algumas têm usos limitados que voltam no descanso curto ou longo.',
  personagem: 'Quem o personagem é: aparência, personalidade, história e anotações livres.',
  companheiros:
    'Criaturas que acompanham o personagem, como companheiros animais, montarias e familiares, cada uma com os próprios números.',
  // termos
  ca: 'Classe de Armadura: o número que um ataque precisa alcançar para acertar o personagem.',
  proficiencia:
    'Bônus de proficiência: soma nas coisas em que o personagem é treinado (perícias, salvaguardas, armas, ferramentas, magias). Cresce com o nível.',
  deslocamento: 'Deslocamento: quantos metros o personagem pode andar no turno.',
  inspiracao:
    'Inspiração heroica: o mestre dá por uma boa ideia ou boa interpretação. Gaste para rolar de novo um dado e ficar com o novo resultado.',
  exaustao:
    'Exaustão vai de 1 a 6. Cada nível dá −2 nos testes de d20 e −1,5 m de deslocamento. O descanso longo tira 1 nível; no nível 6, o personagem morre.',
  salvaguarda:
    'Salvaguarda: o teste para resistir a um perigo. Rola d20 + modificador do atributo (+ proficiência, se marcada).',
  pericia:
    'Perícia: uma habilidade ligada a um atributo. O bônus é o modificador do atributo, mais a proficiência se o personagem for treinado.',
  sintonizacao:
    'Sintonização: o vínculo com um item mágico, feito durante um descanso curto. Alguns itens só funcionam sintonizados; no máximo 3 ao mesmo tempo.',
  cdDeMagia:
    'CD de magia: o número que o alvo precisa alcançar na salvaguarda para resistir às suas magias (8 + proficiência + modificador do atributo).',
  ataqueDeMagia:
    'Ataque de magia: bônus para acertar magias que pedem jogada de ataque (proficiência + modificador do atributo).',
  nivelDeMagia:
    'Nível de magia indica o poder da magia. Algumas traduções e mesas chamam de círculo ou ciclo: é a mesma coisa. Truques são o nível 0.',
  concentracao:
    'Concentração: a magia dura enquanto você mantém o foco. Marque o C para lembrar qual está ativa.',
} satisfies Record<string, string>
