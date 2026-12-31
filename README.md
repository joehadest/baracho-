# Baracho Soluções e Serviços

Site institucional em produção em [barachosolucoes.com](https://www.barachosolucoes.com/) focado em isolamento térmico e serviços industriais. Página única prerenderizada em **Preact + Vite**, com cena 3D do topo desenhada em **WebGL2** puro, visualizador de amostras em **Three.js**, animações com **GSAP + Lenis** e estilização em **Tailwind CSS v4**.

O site abre a olho nu, com o metal como ele é. O botão "Ver o calor" desce uma câmera térmica sobre a mesma cena:
ali, cor é temperatura, e a linha de vapor esfria conforme a página a isola.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera dist/, já com o HTML pronto
```

## Onde mudar cada coisa

| O quê | Arquivo |
| --- | --- |
| Título do topo | `src/components/Hero/Hero.jsx`; depois, `npm run posteres` e `npm run video`, que também o mostram |
| Serviços e lista "Também atendemos" | `src/data/services.js` |
| Obras e fotos, por estado | `src/data/fieldwork.js` (fotos em `public/images/campo`) |
| Pontos do mapa | `src/data/mapa.js` |
| Telefones, e-mail, WhatsApp e Instagram | `src/data/contato.js` e os dados no topo do `index.html` |
| Menu | `src/data/menu.js` |
| Valores, missão e visão | `src/components/About/About.jsx` |
| Conta de perda de calor e premissas | `src/lib/calor.js` |
| Cores (escala térmica, alumínio, tinta) | `src/index.css` e `src/lib/termico.js` |

Todas as temperaturas e perdas que aparecem na página, no topo inclusive, saem de `src/lib/calor.js`.
Mudar uma premissa lá muda os textos, a cena e a calculadora juntos.

## A cena do topo

| Arquivo | Papel |
| --- | --- |
| `blender/linha.py` | Modela a instalação e assa luz e calor em cada vértice → `public/cena/linha.bin` (100 KB) |
| `src/cena/roteiro.js` | Câmera e montagem em cada capítulo da rolagem |
| `src/cena/palco.js` | Liga rolagem, ponteiro e o botão "Ver o calor" à cena |
| `src/cena/pecas.js` | Lã, chapas, cintas e jaqueta, geradas no navegador |
| `src/cena/sombreadores.js` | A visão a olho nu e a câmera térmica |

As imagens paradas de `public/cena` (`espera` e `pronta`) são fotos dessa mesma cena, usadas enquanto
ela carrega e quando não há WebGL. Mudou a câmera, o modelo ou o título, rode `npm run posteres` com o `npm run dev` aberto.

## Compartilhamento

`public/og.jpg` é a imagem que aparece no WhatsApp e nas redes, feita pelo mesmo `npm run posteres`. Elas exigem o endereço completo do site:
na Vercel ele é preenchido sozinho; em outro servidor, defina `SITE_URL=https://…` no build.

## Vídeo de divulgação

`npm run video` grava o vídeo de lançamento a partir do próprio site, quadro a quadro, em `divulgacao/`:
o vídeo em pé de 30 s para o Reels (1080 × 1920, com trilha) e a capa. Precisa do Chrome e do ffmpeg e leva cerca de três minutos.
Mudou o site? É só gravar de novo.

| Arquivo | Papel |
| --- | --- |
| `scripts/video/roteiro.js` | Tempos e legendas, os mesmos para a imagem e para o som, e o crédito opcional do cartão final |
| `scripts/video/filme.js` | A câmera e a montagem do isolamento na primeira parte |
| `scripts/video/site.js` | O que o dedo faz no site e os dados fictícios do formulário |
| `scripts/video/som.mjs` | A trilha, toda gerada em código, sem música nem som de terceiros |

`npm run video -- 12 14.5` grava só um trecho, sem som, e `npm run video -- capa` refaz só a capa.
