# Regras e configurações

As regras base e as opções vêm de um *Manual de Regras e Variações — LUDO*
que o dono do projeto forneceu. Cada caixa de marcar do manual vira uma
opção da partida, escolhida antes de começar e mostrada a todos.

O manual não é distribuído com o projeto: ele usa o nome de um app
comercial e deixa opções sem definir (parte do preset Turbo, o que fazer
depois do vencedor, quem começa). Este documento é a referência completa:
todas as opções do manual, e as decisões do app onde ele não diz.

## O tabuleiro

O tabuleiro clássico tem 15 × 15 casas:

- **Bases:** uma por cor, nos quatro cantos. Os peões começam ali.
- **Percurso:** 52 casas, uma volta no sentido horário. Cada cor tem uma
  **casa de saída** colorida.
- **Reta final:** 5 casas exclusivas de cada cor, que levam ao **centro**.
- **Estrelas:** 4 casas no meio do percurso, 8 casas depois de cada saída.
  Só valem como casas seguras se a opção 2.1 incluí-las.

Um peão percorre as 52 casas do percurso, menos a última, que levaria de
volta à saída. Entra na reta final e chega ao centro. São 56 passos ao todo
desde a casa de saída.

Ordem das cores (sentido horário): vermelho, verde, amarelo, azul. Com 2
jogadores, recomendo cores opostas (vermelho e amarelo), como num tabuleiro
de verdade.

**Quem começa:** o manual não diz. O app segue o costume: cada um joga o
dado, começa quem tirar o maior número, e quem empatar joga de novo. O
resultado é escolhido em "Quem começa", na configuração; depois, a vez segue
no sentido horário. O app não rola dados, então não faz esse sorteio.

## As opções

Na coluna "Clássico", "Dinâmico" e "Turbo", ✓ marca a opção que cada
preset usa (detalhes na seção seguinte).

### 1.1 Saída da base

| Opção | Regra | Clássico | Dinâmico | Turbo |
| --- | --- | :---: | :---: | :---: |
| Apenas 6 | Só o 6 tira peão da base, e dá jogada extra | | ✓ | |
| 1 ou 6 | O 6 tira peão e dá jogada extra; o 1 também tira, mas encerra a vez | ✓ | | ✓ |
| Início acelerado | Cada jogador começa com 1 peão na casa de saída; os outros saem com 6 (ou com 1 e 6) | | | ✓ |

O "início acelerado" combina com uma das duas anteriores: ele define quantos
peões começam fora, e a outra define com que número os demais saem. No app,
viram dois controles: "Sai com: só 6 / 1 ou 6" e "Começar com 1 peão fora:
sim / não".

O peão que sai da base vai para a casa de saída, e essa casa não conta como
passo. Quem tira 6 com peões já fora pode escolher entre tirar outro peão
ou andar 6 com um deles.

### 1.2 Três 6 seguidos

| Opção | Regra |
| --- | --- |
| Anula e passa a vez | O terceiro 6 seguido não vale e a vez passa |
| Sem limite | Joga de novo enquanto tirar 6 |

Os presets do manual não dizem qual usar. O app usa **sem limite** no
Clássico (é o costume no tabuleiro físico) e **anula** no Dinâmico e no
Turbo.

Com "anula", os dois primeiros movimentos continuam valendo; só o terceiro
é descartado. Algumas regras devolvem o peão do terceiro 6 à base; isso não
está no manual e fica de fora.

### 2.1 Casas seguras

| Opção | Regra | Clássico | Dinâmico | Turbo |
| --- | --- | :---: | :---: | :---: |
| Só as 4 saídas | Apenas a casa de saída de cada cor é segura | ✓ | | ✓ |
| Saídas e estrelas | Também as 4 estrelas (8 casas seguras) | | ✓ | |
| Nenhuma (agressivo) | Qualquer peão fora da reta final pode ser capturado, até na saída | | | |

Em casa segura, peões de cores diferentes convivem. A reta final e o
centro são sempre seguros, porque só a cor dona entra neles.

### 2.2 Ao capturar

| Opção | Regra | Clássico | Dinâmico | Turbo |
| --- | --- | :---: | :---: | :---: |
| Sem bônus | O rival volta à base; a vez segue normal | ✓ | | ✓ |
| Jogada extra | Quem captura joga o dado de novo | | ✓ | |
| Avanço bônus | Quem captura anda +10 ou +20 casas (combinado) com qualquer peão | | | |

Uma captura acontece quando o peão **para** exatamente numa casa não
segura ocupada por **um** peão adversário. Passar por cima não captura.
Em todas as opções o peão capturado volta para a **base** (não para a casa
de saída) e precisa do número de saída para voltar ao jogo; a opção só muda
o que ganha quem capturou.

### 3.1 Torres

Dois (ou mais) peões da mesma cor na mesma casa formam uma torre. Um peão
adversário sozinho não captura uma torre.

| Opção | Regra | Clássico | Dinâmico | Turbo |
| --- | --- | :---: | :---: | :---: |
| Bloqueio total | Ninguém passa nem para na torre até ela ser desfeita; em casa segura, a torre não impede a saída da base de quem é dono da casa | ✓ | | |
| Só imunidade | A torre não pode ser capturada, mas pode ser ultrapassada | | ✓ | ✓ |
| Sem torres | Dois peões juntos não ganham proteção nem bloqueiam | | | |

O preset Turbo do manual não fala de torres. O app usa "só imunidade",
porque bloqueios alongam a partida, o contrário do que o Turbo quer.

### 4.1 Chegada ao centro

| Opção | Regra | Clássico | Dinâmico | Turbo |
| --- | --- | :---: | :---: | :---: |
| Número exato | Só entra no centro com o número exato; se sair mais, usa outro peão ou passa | ✓ | ✓ | |
| Bate-volta | Chega ao centro e recua as casas que sobraram | | | ✓ |

No bate-volta, o peão só recua dentro da própria reta final, onde não há
capturas.

### 4.2 Vitória

| Opção | Regra | Clássico | Dinâmico | Turbo |
| --- | --- | :---: | :---: | :---: |
| Partida completa | Vence quem levar os 4 peões ao centro | ✓ | ✓ | |
| Partida rápida | Vence quem levar 1 ou 2 peões (combinado) | | | 2 peões |

## Os presets

Os nomes seguem o resumo do manual. A segunda linha dele aparece como
**Dinâmico** no app, que não usa o nome de outro app
([ADR 0006](architecture/adr-0006-configurable-rules.md)).

| Preset | Saída | 3 seis | Seguras | Captura | Torres | Centro | Vitória |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Clássico brasileiro** | 1 ou 6 | sem limite* | só saídas | sem bônus | bloqueio total | exato | 4 peões |
| **Dinâmico** | só 6 | anula* | saídas e estrelas | jogada extra | só imunidade | exato* | 4 peões* |
| **Turbo** | 1 ou 6, com 1 peão fora | anula* | só saídas* | sem bônus* | só imunidade* | bate-volta | 2 peões |

\* Escolha do app onde o manual não diz
([ADR 0006](architecture/adr-0006-configurable-rules.md)).

Mudar qualquer opção depois de escolher um preset transforma a partida em
**Personalizado**, mostrando o que mudou.

## Como uma vez funciona

1. O jogador rola o dado e informa o número. O número inteiro move **um**
   peão: não se divide entre peões (o manual não prevê a divisão, e o Ludo
   tradicional não a usa).
2. O app calcula os **movimentos possíveis** com esse número:
   - tirar um peão da base, se o número permite;
   - andar com cada peão em jogo, se o caminho não está bloqueado por uma
     torre (com bloqueio total) e se ele não passa do centro (com número
     exato).
3. Se não há nenhum movimento possível, a jogada é registrada como "passou"
   e o app avisa ("Ana tirou 5: nenhum peão pode andar"). Ninguém precisa
   tocar em nada.
4. Se há só um movimento possível, o app ainda pede o toque no peão, para
   o jogador ver o que está acontecendo. Na configuração, a opção "Mover
   sozinho quando só há um movimento" dispensa o toque.
5. Feito o movimento, o app aplica: captura (o rival volta à base), torre,
   chegada ao centro, bônus.
6. **Joga de novo** se tirou 6 (respeitando a regra dos três 6), se
   capturou e a regra dá jogada extra, ou se ainda tem um avanço bônus a
   usar. Senão, a vez passa para o próximo jogador.
7. **Jogador trancado:** se nenhum número de 1 a 6 permite ao próximo
   jogador mover algum peão (todos presos atrás de uma torre, por
   exemplo), o app passa a vez dele sozinho, sem pedir o dado, e avisa
   ("Ana não pode mover com nenhum número: passa a vez"). Pelas regras ele
   jogaria o dado e passaria; o app só poupa esse lance inútil. A
   passagem fica no histórico, não conta como jogada e é desfeita junto
   com a jogada que a causou. Se todos os jogadores ainda em jogo
   estiverem trancados, o app não passa nenhuma vez: segue com o dado,
   como num tabuleiro de verdade.

### Combinações que o manual não detalha

| Situação | No app |
| --- | --- |
| Tirou 6 **e** capturou, com "jogada extra" | Uma jogada extra só (não acumula duas) |
| Avanço bônus sem nenhum peão que possa andar +10/+20 | O bônus se perde |
| Avanço bônus que cai numa casa com adversário | Captura normalmente, e pode gerar outro bônus |
| Saída com 1 em "1 ou 6", e o 1 era o terceiro número da vez (depois de dois 6) | Tira o peão e encerra a vez, como sempre |
| Peão sai da base para a casa de saída ocupada por adversário | Com a saída segura, convivem; no modo agressivo, captura |
| Torre na casa de saída de outra cor, com bloqueio total | Bloqueia a passagem dos outros, mas não impede o dono da casa de tirar peão da base (como diz o manual) |
| Torre da própria cor, com bloqueio total | Não bloqueia o dono: a torre barra só os rivais |
| Peões de quem já terminou (partida rápida) | Saem do jogo: não bloqueiam nem podem ser capturados |
| Três ou mais peões da mesma cor na mesma casa | Contam como torre |
| Movimento obrigatório | Se há movimento possível, o jogador precisa fazer um. A vez só passa sem mover quando não há nenhum |

### Fim da partida e classificação

- **O vencedor** é o primeiro a completar o objetivo (4 peões, ou 1 ou 2 na
  partida rápida).
- **Os demais lugares:** a partida continua até restar um jogador, como no
  tabuleiro, e a classificação segue a ordem em que cada um terminou. A
  opção "Parar no vencedor" (ligada no Turbo) encerra no vencedor e ordena
  os outros por peões no centro e depois por casas andadas
  ([ADR 0004](architecture/adr-0004-ranking-and-end-of-game.md)).
- Entre quem terminou não há empate: cada vez tem um único jogador. Quem
  não terminou e está igual em peões e casas divide a posição (1, 2, 2, 4).
