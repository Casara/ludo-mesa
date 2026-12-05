# Conceito

O documento que propôs o Ludo Mesa, antes da primeira versão. As regras
estão em [regras.md](regras.md); as decisões, nos
[ADRs](architecture/).

## A ideia

Um app de Ludo para jogar **em volta da mesa**, com dados de verdade:

1. Na sua vez, o jogador rola o dado físico.
2. Toca no número que saiu.
3. O app destaca os peões que podem andar com esse número e mostra onde
   cada um vai parar. O contorno é vermelho quando a jogada come um
   adversário.
4. O jogador toca no peão. O app move, aplica as regras (captura, torre,
   jogada extra) e passa a vez.

O app é **o tabuleiro e o juiz**. O dado continua na mão de quem joga.

## Por que dados físicos

- **O gesto faz parte do jogo.** Chacoalhar, soltar, torcer pelo 6: é o que
  os apps de Ludo trocam por um botão.
- **Ninguém desconfia do sorteio.** Em app com dado virtual sempre aparece
  alguém dizendo que "o app está roubando". Com o dado na mesa, a sorte é
  de todos.
- **É a mesma proposta do Bozó Placar**, que já está em uso: o app cuida do
  que é chato ou causa discussão, e o que é divertido continua físico.

## O que o app resolve que o tabuleiro de papelão não resolve

- **As regras da casa ficam combinadas antes**, à vista de todos, e
  aplicadas igualmente. As variações do manual (saída com 1 ou 6, torres,
  casas seguras, bônus de captura, bate-volta) são justamente o que gera
  discussão no meio da partida.
- **Ninguém conta casas errado** nem esquece de quem é a vez.
- **Desfazer** um toque errado, coisa que no tabuleiro vira briga.
- **A partida fica salva**: dá para parar e continuar depois, mesmo fechando
  o app.
- **Sem tabuleiro em casa**, basta um tablet ou celular e um dado.

## Para quem é

- Famílias e grupos que jogam Ludo presencialmente e já brigam pelas
  regras.
- Quem tem dado mas não tem tabuleiro (ou tem o tabuleiro sem metade dos
  peões).
- Crianças aprendendo: o app mostra para onde cada peão pode ir.

## Onde roda

- **Tablet deitado no meio da mesa:** é o uso principal. O tabuleiro fica
  grande e todos veem.
- **Celular:** funciona, com o tabuleiro em cima e o dado embaixo, passado
  de mão em mão ou na mesa.
- **Computador ou TV**, para quem quiser: o layout de tablet serve.

Como o Bozó Placar, seria um PWA: abre pelo navegador, pode ser instalado,
funciona sem internet e não precisa de conta. As partidas ficam salvas
apenas no aparelho.

## O que entra na primeira versão

- 2 a 4 jogadores, cada um com uma cor, com ordem de jogo definida na
  configuração.
- Todas as opções do manual (veja [regras.md](regras.md)) e os três
  presets: Clássico brasileiro, Dinâmico e Turbo.
- Informar o dado, ver os peões que podem andar e o destino de cada um,
  tocar para mover.
- Passar a vez quando nenhum peão pode andar (automático, com aviso).
- Desfazer quantas jogadas quiser.
- Classificação final, com destaques da partida (capturas, seis tirados).
- Compartilhar o resultado e o app, regras na própria tela, temas claro e
  escuro, offline.

## O que fica de fora (por enquanto)

- **Dado virtual.** Até poderia ser uma opção para quem esqueceu o dado,
  mas tira o diferencial. Deixaria para depois, se pedirem.
- **Jogar contra o computador** e **jogar online**: é outro produto.
- **Duplas** (cores opostas jogando juntas): existe em algumas regras
  regionais, mas não está no manual. Fica como possível extra.
- **Tabuleiros de 5 ou 6 jogadores.**
- **Animações elaboradas.** A primeira versão move o peão casa a casa, de
  forma simples.

## Riscos e cuidados

- **Muitas opções de regra assustam.** Por isso a configuração mostra
  primeiro os três presets. O ajuste fino fica numa tela à parte.
- **Celular com 4 jogadores é apertado.** As casas ficam com uns 24 px. Dá
  para tocar, mas é preciso cuidado com a área de toque. Tocar no peão ou
  no destino destacado ajuda.
- **Nome e aparência.** "Ludo" é um jogo tradicional, de domínio público,
  então o nome pode ser usado. Mas o app não deve se parecer com nenhum app
  comercial de Ludo: nem o nome, nem a arte. O manual chama um dos presets
  de "Padrão Ludo King", nome de um app comercial. No app ele
  aparece como **Dinâmico**, e a origem fica registrada só na documentação.
