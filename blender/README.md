# Cenas 3D (Blender 5.3)

As animações 3D do site são geradas a partir destes scripts — o `.blend` é
recriado a cada execução, então o script é a fonte da verdade.

| Script | Onde aparece | Saída |
| --- | --- | --- |
| `anatomia.py` | Seção "Anatomia do isolamento térmico" (scroll) | 144 quadros PNG com fundo transparente |
| `estudio.py` | Peças 3D em primeiro plano no carrossel do Hero (`tubo`, `perfil`, `mosquetao`) | 3 PNG com transparência → `public/images/estudio/*.webp` |
| `hero.py` | Fundo em vídeo do topo do site (loop de 7 s) | 168 quadros PNG 1920×1080 |
| `servicos.py` | Imagens do índice de Serviços (proteção passiva e isolamento acústico) | 2 PNG 1000×1250 → `public/images/servicos/*.webp` |

## Gerar de novo

```bash
# Anatomia (~7 min numa RTX 3060 Ti)
blender --background --factory-startup --python blender/anatomia.py -- <pasta-quadros>
npm run sequence -- <pasta-quadros> anatomia      # -> public/sequences/anatomia

# Estúdio do hero (tubo, perfil e mosquetão)
blender --background --factory-startup --python blender/estudio.py -- .temp/estudio
npm run studio -- .temp/estudio                   # -> public/images/estudio/*.webp

# Hero (~45 min: a névoa volumétrica pesa)
blender --background --factory-startup --python blender/hero.py -- <pasta-quadros>
ffmpeg -framerate 24 -i <pasta-quadros>/h_%04d.png -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -g 48 -movflags +faststart -an public/video/hero/hero-1080.mp4
ffmpeg -framerate 24 -i <pasta-quadros>/h_%04d.png -vf scale=1280:-2 -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -g 48 -movflags +faststart -an public/video/hero/hero-720.mp4
```

Opções úteis: `--test` (5 quadros em meia resolução), `--frames 70-80`,
e em `anatomia.py` o `--check`, que mede o enquadramento sem renderizar.
