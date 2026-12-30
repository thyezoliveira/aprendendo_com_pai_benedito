# Aprendendo com o Pai Benedito

Jogo da memória educativo de Umbanda desenvolvido para o **Templo de Umbanda Pai Benedito** ([`@templodepaibenedito_`](https://www.instagram.com/templodepaibenedito_/)), com cartas ilustradas das 23 entidades e Orixás, cartões educativos a cada par encontrado, efeitos sonoros comemorativos (incluindo o coro de *"Axé!"* com palmas), animações 3D e ranking global pronto para deploy na **Netlify**.

## Funcionalidades

- **3 níveis de dificuldade** (baralho embaralhado aleatoriamente via **Fisher-Yates** a cada partida, iniciando com todas as cartas viradas para baixo):
  - **Fácil**: 6 pares (12 cartas)
  - **Médio**: 12 pares (24 cartas)
  - **Difícil**: 23 pares (46 cartas — baralho completo)
- **Animação 3D em perspectiva**:
  - Ao clicar, cada carta se eleva acima do tabuleiro com sombra dinâmica projetada em uma camada dedicada (`card-shadow`, fora da cadeia `perspective`/`preserve-3d` para evitar achatamento do 3D) e realiza o *flip* horizontal revelando a face.
  - Em caso de par diferente, há tremor suave e retorno animado ao verso.
  - Em caso de par igual, as duas cartas deslizam até o centro da tela, unem-se com brilho dourado e desaparecem suavemente, mantendo seus espaços originais vazios sem deslocar as demais cartas.
- **Cartão educativo a cada par encontrado**:
  - Pausa o cronômetro automaticamente e exibe a arte ampliada, a linha de Umbanda, a saudação tradicional e uma explicação curta e respeitosa sobre a entidade/Orixá. Ao fechar, o cronômetro é retomado (ou a tela final de vitória é exibida se for o último par).
- **Efeitos sonoros em MP3** (com botão de som/mudo salvo no navegador):
  - `virar_carta.mp3`: som sutil de carta virando.
  - `erro.mp3`: dois tons amadeirados suaves para par diferente.
  - `axe_comemoracao.mp3`: mix masterizado a partir das duas vozes de `sfx/audios/axe.mp3` (`axe_voz1.mp3` e `axe_voz2.mp3`) proclamando *"Axé!"* com nitidez em estéreo e palmas quentes de grupo logo em seguida.
  - `vitoria.mp3`: fanfarra acolhedora de agogô e sinos ao concluir a partida.
- **Sistema de pontuação e Ranking Top 10**:
  - **Acerto**: `+100` pontos + bônus de sequência (`+25 × (sequência - 1)`, até `+125`).
  - **Erro**: `-10` pontos (mínimo `0`).
  - **Bônus ao finalizar**: bônus de eficiência (baseado em `pares / jogadas`) e bônus de tempo (comparado ao tempo-alvo `pares × 12 s`).
  - Ranking separado em abas (**Fácil / Médio / Difícil**, Top 10 cada), ordenado por maior pontuação, menor tempo e menos jogadas. O nome/apelido é solicitado ao finalizar a partida (com o último nome lembrado localmente).
  - Persistência global via **Netlify Functions + Netlify Blobs** (`/api/ranking`), com *fallback* automático para `localStorage` ao rodar fora da Netlify.
- **Versão mobile dedicada e acessibilidade**:
  - Fundo vertical próprio para celulares (`fundo_mobile.jpeg` / `fundo_mobile.webp`) com enquadramento adaptado para telas retrato e grade ajustada para exibir o modo Fácil em `3×4` dentro de uma única tela.
  - **Popup empilhado de acessibilidade (mobile)**: ao clicar em cada carta no celular, um card de alto contraste sobe na parte inferior da tela exibindo o nome e a linha da carta por **3 segundos**. Novas aberturas sobem à frente enquanto os cards anteriores descem atrás em pilha e somem em ordem, acompanhando o ritmo do jogador sem bloquear os toques no tabuleiro.
- **Identidade visual e proteção básica**:
  - Cenário de altar em linho com título estilizado recortado e sombreado no topo, marcas d'água do templo ampliadas e legíveis tanto no desktop quanto no mobile (selo circular de `640×640` WebP no canto inferior direito + marca central suave **atrás** das cartas), bloqueio de clique direito/arraste nas artes e link clicável para o Instagram [`@templodepaibenedito_`](https://www.instagram.com/templodepaibenedito_/).
  - Layout responsivo para desktop, tablet e celular.

## Tecnologias utilizadas

- **Vite 6** + **HTML5** + **CSS3** + **JavaScript (ES Modules)**
- **Web Audio API** com *fallback* para `HTMLAudioElement`
- **Netlify Functions** + **`@netlify/blobs`** (ranking global sem banco externo)
- **Python 3 (Pillow / NumPy)** para otimização das imagens em WebP e síntese/mixagem de áudio com **FFmpeg**

## Estrutura do projeto

```text
.
├── index.html                    # Estrutura HTML, modais e metadados PT-BR
├── netlify.toml                  # Build, publish (dist) e redirect /api/ranking
├── netlify/
│   └── functions/
│       └── ranking.mjs           # API GET/POST com @netlify/blobs e validação
├── package.json                  # Scripts Vite e dependências
├── vite.config.js                # Configuração do Vite
├── scripts/
│   └── optimize_assets.py        # Converte imagens para WebP e recorta título
├── images/                       # Artes originais em alta resolução (300 DPI)
│   ├── cards/                    # 23 cartas ilustradas (sem plaquinha/numeração)
│   ├── cartas_bkp/               # Backups originais das 23 cartas
│   ├── exemplo de layout.jpeg    # Referência visual da tela montada
│   ├── fundo.jpeg                # Fundo de altar em linho (desktop)
│   ├── fundo_mobile.jpeg         # Fundo de altar vertical dedicado (mobile)
│   ├── logo.jpeg                 # Logo do templo
│   ├── marca_dagua_branco.png    # Marca d'água branca
│   ├── marca_dagua_preto.png     # Marca d'água preta (usada no selo e fundo)
│   ├── titulo_estilizado.png     # Título estilizado original
│   └── verso_das_cartas.jpeg     # Arte do verso das cartas
├── sfx/                          # Áudios originais e finais em MP3
│   ├── audios/                   # Gravações base e recortes (axe.mp3, axe_voz1.mp3, axe_voz2.mp3, axe1.mp3, axe2.mp3)
│   ├── axe_comemoracao.mp3       # Mix masterizado "Axé!" + palmas
│   ├── virar_carta.mp3           # Efeito de virar carta
│   ├── erro.mp3                  # Efeito de erro suave
│   └── vitoria.mp3               # Fanfarra de vitória
├── public/
│   └── assets/                   # Assets otimizados (~3,52 MB) servidos pelo Vite
│       ├── cards/                # 23 WebP (540×720), incl. iansa_oya.webp
│       └── sfx/                  # Cópias dos 4 MP3 finais
└── src/
    ├── main.js                   # Orquestração da UI, animações 3D e modais
    ├── components/
    │   └── cardNameStack.js      # Pilha animada de popups de 3s (acessibilidade mobile)
    ├── data/
    │   └── cards.js              # Dificuldades e textos educativos das 23 cartas
    ├── game/
    │   └── engine.js             # Motor puro (embaralhamento, pontuação, timer)
    ├── services/
    │   ├── audio.js              # Reprodução de SFX e toggle de mudo
    │   └── ranking.js            # Cliente /api/ranking + fallback localStorage
    └── styles/
        ├── main.css              # Estilos responsivos (desktop/mobile), modais e 3D
        └── cardNameStack.css     # Estilos da pilha inferior de nomes no mobile
```

## Como executar localmente

### Pré-requisitos

- **Node.js** 18+ (testado com Node 22)
- **Python 3** com `Pillow` e `numpy` (apenas se precisar rodar novamente a otimização de imagens)

### Passo a passo

```bash
# 1. Instalar dependências
npm install

# 2. Iniciar servidor de desenvolvimento
npm run dev

# 3. Gerar build de produção (pasta dist/)
npm run build

# 4. Pré-visualizar o build de produção localmente
npm run preview
```

> **Observação:** ao rodar com `npm run dev` ou `npm run preview`, o endpoint `/api/ranking` não está ativo e o jogo usa automaticamente o `localStorage` do navegador para exibir e salvar o ranking localmente.

### Reotimizar assets (imagens e sons)

Sempre que alterar algum arquivo original em `images/` ou `sfx/`, execute:

```bash
npm run optimize-assets
```

O script recorta automaticamente as margens transparentes excedentes de `images/titulo_estilizado.png`, gera os WebPs otimizados em `public/assets/` (incluindo o mapeamento seguro de `iansa(oya).jpeg` para `iansa_oya.webp`) e copia os 4 efeitos `.mp3` de `sfx/` para `public/assets/sfx/`.

## Como publicar na Netlify

1. Conecte este repositório Git na Netlify.
2. As configurações de build já estão definidas em [`netlify.toml`](netlify.toml):
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Functions directory**: `netlify/functions`
   - **Redirect**: `/api/ranking` → `/.netlify/functions/ranking` (`status = 200`)
3. Após o deploy, a função `netlify/functions/ranking.mjs` usa automaticamente o **Netlify Blobs** (store `pai-benedito-ranking`) para persistir o Top 10 global de cada dificuldade, sem necessidade de configurar banco de dados externo.

## Personalização

- **Textos educativos e saudações**: edite o array `CARDS` em [`src/data/cards.js`](src/data/cards.js).
- **Regras de pontuação e tempo-alvo**: ajuste `DIFFICULTIES` em `src/data/cards.js` e `computeCompletionBonus` / `flip` em [`src/game/engine.js`](src/game/engine.js).
- **Efeitos sonoros**: substitua qualquer `.mp3` em `sfx/` mantendo o mesmo nome (`virar_carta.mp3`, `erro.mp3`, `axe_comemoracao.mp3` ou `vitoria.mp3`) e rode `npm run optimize-assets`.

## Licença e direitos autorais

As ilustrações, a marca e os áudios deste projeto pertencem ao **Templo de Umbanda Pai Benedito** ([`@templodepaibenedito_`](https://www.instagram.com/templodepaibenedito_/)).
