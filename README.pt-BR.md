# Ludo Mesa

[![CI](https://github.com/Casara/ludo-mesa/actions/workflows/ci.yml/badge.svg)](https://github.com/Casara/ludo-mesa/actions/workflows/ci.yml)
[![Deploy](https://github.com/Casara/ludo-mesa/actions/workflows/pages.yml/badge.svg)](https://github.com/Casara/ludo-mesa/actions/workflows/pages.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)

Um tabuleiro de Ludo para jogar **em volta da mesa, com dado de verdade**.
Você rola o dado; o app é o tabuleiro e o juiz. Ele mostra quais peões
podem andar e onde cada um vai parar, aplica as regras da casa combinadas
antes e nunca rola dado nenhum.

Read this in [English](README.md).

**Abra:** <https://casara.github.io/ludo-mesa/>

## Recursos

- Toque no número que saiu no dado; os peões que podem andar ganham um
  anel, e o destino de cada um um círculo tracejado (vermelho quando
  come). Toque no peão, no destino ou no movimento na lista embaixo do
  tabuleiro. Cada peão mostra o seu número, o mesmo dos movimentos e do
  histórico ("Peão 2: anda 3").
- Todas as opções do manual de regras ([docs/regras.md](docs/regras.md)):
  sair da base com 6 ou com 1 e 6, início acelerado com um peão fora, três
  6 seguidos, casas seguras, o que a captura dá (nada, outra jogada ou um
  avanço bônus de +10/+20), torres, número exato ou bate-volta no centro,
  partida completa ou rápida.
- Três presets: **Clássico brasileiro**, **Dinâmico** e **Turbo**, e o
  **Personalizado**. As regras da partida em andamento ficam a um toque.
- Um número que nenhum peão pode usar passa a vez sozinho, com aviso. Fora
  isso, mover é obrigatório.
- Quem não pode mover com nenhum número (todos os peões presos atrás de uma
  torre, por exemplo) tem a vez passada sem jogar o dado, até poder andar.
- 2 a 4 jogadores, cada um no canto da sua cor, no sentido horário.
- A partida continua depois do vencedor para definir todas as posições (ou
  para no vencedor, como no Turbo). O resultado mostra a ordem de chegada
  e os destaques: mais capturas, mais 6, mais peões comidos.
- Desfazer quantas jogadas quiser, mesmo depois do fim. A partida é salva
  a cada jogada.
- Compartilhar o app, ou o resultado de uma partida em texto, pela folha de
  compartilhamento do celular (WhatsApp, Telegram, e-mail...); onde ela não
  existe, o texto é copiado.
- Feito para um tablet deitado na mesa, e funciona no celular. Temas
  claro, escuro e do sistema; o tabuleiro mantém as cores nos dois.
- Instalável como app (PWA), funciona offline, mantém a tela acesa durante
  a partida.

## As regras, em resumo

| Preset | Saída da base | Três 6 | Casas seguras | Captura | Torres | Centro | Vence com |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Clássico brasileiro | 1 ou 6 | sem limite | saídas | nada | bloqueiam | exato | 4 peões |
| Dinâmico | só 6 | anula | saídas e estrelas | jogada extra | imunes | exato | 4 peões |
| Turbo | 1 ou 6, um peão fora | anula | saídas | nada | imunes | bate-volta | 2 peões |

Todas as opções, e o que o app faz onde o manual não diz, estão em
[docs/regras.md](docs/regras.md).

## Telas

Todas as telas do app, refeitas a partir do código por `make screenshots`.

### Configuração

Cada jogador senta no canto da sua cor; escolha quem começa e as regras.
O card "Personalizado" abre todas as opções do manual, a partir das regras
escolhidas.

| Celular | Tema escuro | Ajustar regras |
| :---: | :---: | :---: |
| <img src="docs/screenshots/setup-phone.png" width="240" alt="Configuração: quatro cores com nomes, quem começa, os presets"> | <img src="docs/screenshots/setup-phone-dark.png" width="240" alt="Configuração no tema escuro"> | <img src="docs/screenshots/rules-editor-phone.png" width="240" alt="O editor de regras: uma escolha por grupo do manual"> |

<img src="docs/screenshots/setup-tablet.png" alt="Configuração no tablet">

### Partida

No tablet deitado na mesa, o tabuleiro ocupa o lado esquerdo. Ana tirou 3:
dois peões podem andar, e um deles come o peão do Caio (círculo tracejado
vermelho).

<img src="docs/screenshots/game-tablet.png"
  alt="Partida no tablet: o tabuleiro, os peões da Ana que podem andar com anéis, o dado com o 3 marcado e os dois movimentos">

<img src="docs/screenshots/game-tablet-dark.png" alt="Partida no tablet, tema escuro">

No celular, o tabuleiro fica em cima:

| Esperando o dado | Escolhendo o peão | Tema escuro | Avanço bônus |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/game-phone.png" width="190" alt="Partida no celular: de quem é a vez e o dado"> | <img src="docs/screenshots/game-phone-pick.png" width="190" alt="Com o 3 marcado: os peões que podem andar e seus destinos"> | <img src="docs/screenshots/game-phone-dark.png" width="190" alt="Partida no celular, tema escuro"> | <img src="docs/screenshots/game-phone-bonus.png" width="190" alt="Depois de uma captura com avanço bônus: escolha um peão para andar 20 casas"> |

Quando alguém termina e a partida continua pelas outras posições:

<img src="docs/screenshots/game-tablet-finish.png" alt="Duda terminou em 1º: um aviso conta, e a partida continua">

Quando uma jogada deixa o próximo jogador sem nenhum número que o faça andar
(aqui, a torre da Ana na saída vermelha barra o último peão da Bia), a vez dele
passa sozinha:

<img src="docs/screenshots/game-tablet-locked.png" alt="A torre da Ana barra o peão da Bia: a vez da Bia passa">

### Resultado

A ordem de chegada e os destaques da partida.

| Resultado | Tema escuro | Turbo, parado no vencedor |
| :---: | :---: | :---: |
| <img src="docs/screenshots/result-phone.png" width="240" alt="Resultado: classificação, destaques e o tabuleiro final"> | <img src="docs/screenshots/result-phone-dark.png" width="240" alt="Resultado no tema escuro"> | <img src="docs/screenshots/result-phone-turbo.png" width="240" alt="Resultado de uma partida Turbo, os outros ordenados por peões no centro e casas andadas"> |

Onde não há folha de compartilhamento, "Compartilhar resultado" copia o
texto:

<img src="docs/screenshots/result-tablet.png" alt="Resultado no tablet, com o aviso Resultado copiado">

### Regras, partidas salvas, confirmações

| Regras | Partida salva | Partida salva ilegível | Descartar a partida |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/rules-phone.png" width="190" alt="Regras: como se joga e as opções escolhidas"> | <img src="docs/screenshots/resume-phone.png" width="190" alt="Abertura com uma partida salva: continuar ou descartar"> | <img src="docs/screenshots/invalid-save-phone.png" width="190" alt="Abertura com uma partida salva que não pôde ser lida, oferecendo descartar"> | <img src="docs/screenshots/discard-phone.png" width="190" alt="Confirmação antes de descartar a partida, no tema escuro"> |

<img src="docs/screenshots/rules-tablet.png" alt="As regras da partida em andamento, no tablet, tema escuro">

## Seus dados ficam no aparelho

Não há servidor nem conta. A partida é salva no armazenamento do navegador
a cada jogada, só naquele aparelho: não aparece em outro celular, tablet ou
computador. Limpar os dados do navegador apaga a partida.

O app não faz requisições próprias depois de carregado: sem estatísticas,
sem cookies, sem fontes ou scripts de outros sites.

## Desenvolvimento

Requer Node.js 22 ou mais novo (veja `.tool-versions`).

```sh
make install   # npm ci
make dev       # http://localhost:5173/ludo-mesa/, também na rede local
make check     # tipos, lint, testes, build
make preview   # serve o build de produção como o GitHub Pages
make screenshots  # refaz docs/screenshots (precisa de Chrome ou Chromium)
make design    # refaz design/ludo-mesa.figcraft e public/og.png (precisa do FigCraft)
make help      # todos os alvos
```

As regras do jogo ficam em `src/domain/`, em TypeScript puro, sem React,
cobertas por testes unitários e por testes de propriedade que jogam
milhares de jogadas sorteadas sob regras sorteadas. Veja o
[AGENTS.md](AGENTS.md) para a arquitetura, as invariantes e as decisões, e
[docs/architecture/](docs/architecture/) para os registros de decisão
(ADRs). A ideia do app está em [docs/conceito.md](docs/conceito.md).

Todas as telas, nos dois temas, estão também em
[design/ludo-mesa.figcraft](design/ludo-mesa.figcraft), um arquivo do
FigCraft refeito a partir do código por `make design`: as cores são
variáveis feitas do tema do app, e o tabuleiro e as partidas vêm do domínio
de verdade.

O Ludo Mesa é irmão do [Bozó Placar](https://github.com/Casara/bozo-placar),
o placar do General Bozó, e segue a mesma estrutura.

## Publicar no GitHub Pages

Cada push na `main` compila, testa e publica o site
(`.github/workflows/pages.yml`). Uma vez, depois de criar o repositório:

1. Crie `https://github.com/Casara/ludo-mesa` com **SHA-256** como formato
   de objetos (veja o [ADR 0003](docs/architecture/adr-0003-sha256-repository.md))
   e envie o código.
2. No repositório, abra **Settings → Pages** e, em **Build and deployment →
   Source**, escolha **GitHub Actions**.
3. Faça push na `main` (ou rode **Deploy to GitHub Pages** à mão na aba
   **Actions**).

O site é servido em `/ludo-mesa/`. Se o repositório mudar de nome, mude o
`base` em `vite.config.ts`.

## Segurança

Veja o [SECURITY.md](SECURITY.md) para relatar uma vulnerabilidade em
privado.

## Licença

[MIT](LICENSE)
