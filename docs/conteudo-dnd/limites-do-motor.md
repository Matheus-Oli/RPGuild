# Limites do motor (D&D 2024)

O que o motor da ficha (`web/src/features/fichas/sistemas/dnd2024/motor/`, `uso/` e os assistentes) **não automatiza**
hoje. Em todos os casos o app mostra um texto ou um lembrete e a pessoa resolve à mão. Vale para o módulo Conteúdo D&D
como entregue (prompts 5 a 10b). Para bônus que a regra não calcula (item mágico, bênção, regra da casa), use o botão
**Ajustes** no cabeçalho da ficha.

## Magias e conjuração

| Limite | Onde aparece | Como resolver à mão |
| --- | --- | --- |
| **Trocar truque ou magia preparada** fora do subir de nível (descanso longo, regra de troca da classe) não tem fluxo. | Card Magias. | Editar a lista de magias da ficha (marcar/desmarcar "preparada", trocar o truque). |
| **Magias das opções do Círculo da Terra** (e outras listas que dependem de uma escolha da subclasse) não entram sozinhas. | Card Magias. | Adicionar as magias "Do catálogo" e marcar como sempre preparadas. |
| **Ataque Extra** só aparece no resumo/texto da característica; o motor não soma ataques por ação. | Característica e resumo do nível. | Rolar o ataque quantas vezes a regra permitir. |

## Recursos, itens e descansos

| Limite | Onde aparece | Como resolver à mão |
| --- | --- | --- |
| **Itens com carga em fórmula** (máximo dado por fórmula, não por número) não calculam o máximo. | Card Recursos, carga do item. | Ajustar o contador. |
| **`regain` em fórmula** (ex.: "1d6+4 cargas ao amanhecer"): o descanso longo não rola a fórmula. | Card Recursos, descanso longo. | Rolar e ajustar o contador à mão depois do descanso. |
| **`dawn` (amanhecer) é tratado como descanso longo**: o recurso volta no descanso longo, não num horário. | Card Recursos. | Se o recurso devia voltar antes do descanso, ajustar o contador. |
| **Duração das ativações sem temporizador**: `duration` e `endsWhen` são texto. | Card Ataques e ações. | Desligar a ativação quando a duração acabar (só Incapacitado e armadura pesada desligam sozinhos). |
| **Ataque Furtivo** e outros **dados extras de característica** não entram sozinhos no dano. | Dano do ataque. | Somar o dado na fórmula do ataque (ou nos Ajustes) quando a regra permitir. |

## Ataques, crítico e condições

| Limite | Onde aparece | Como resolver à mão |
| --- | --- | --- |
| **Alvo Paralisado (ou Inconsciente) a até 1,5 m** vira crítico por regra, mas o app não sabe onde o alvo está: só lembra. | Botão "Tratar como crítico" no ataque. | Clicar em "Tratar como crítico" antes de rolar o dano. |
| **`kh`/`kl` no dobro do crítico**: o crítico dobra todos os dados da fórmula, inclusive o número de mantidos. | Fórmula do dano em crítico. | Reescrever a fórmula do dano nesse caso (raro). |
| **Condições com `when`** (efeito só em certa situação) não entram na conta: viram lembrete. | Dica (i) do número e card de condições. | Aplicar a situação à mão ou rolar com vantagem/desvantagem no seletor da bandeja. |
| **Condições só têm efeito em ficha com `ref`**: sem o catálogo, o motor não lê os `effects` da condição (a exaustão funciona nas duas). | Card de condições. | Usar o seletor Normal/Vantagem/Desvantagem e os Ajustes. |
| **Falha automática** (ex.: Paralisado falha FOR e DES) é só aviso na rolagem. | Dica do botão de rolar. | A pessoa decide o resultado. |
| **Pedido de teste do mestre** é só teste (atributo, perícia, salvaguarda, iniciativa): não há dano nem crítico. | Card do pedido. | — |

## Criação e níveis

| Limite | Onde aparece | Como resolver à mão |
| --- | --- | --- |
| **Opções de regra da campanha** (rolar atributos, rolar PV) só mudam o que o front oferece: a API não impede rolar 4d6 por conta própria. | Configurações da campanha. | Combinar com a mesa. |
| **`optionalRules`** (regras opcionais da campanha) é guardado, mas nenhuma regra opcional é conhecida ainda. | — | Sem tela. |
| **Legacy** (SRD 5.1) é jogado com as regras de 2024; `abilityBonuses` de raças antigas é ignorado. | Selo "Legacy". | Ajustar nos Ajustes se a mesa usar o bônus antigo. |

> Este arquivo é o resumo único: ao fechar um limite no código, tire a linha daqui.
