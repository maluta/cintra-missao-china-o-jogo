#!/usr/bin/env bash
# Gera os rasters de ícone a partir dos SVGs master (os únicos arquivos de
# ícone que se edita à mão):
#
#   icons/doc/icon.svg   → icons/doc/favicon.ico + icons/doc/apple-touch-icon.png
#   icons/jogo/icon.svg  → ./favicon.ico + ./apple-touch-icon.png + ./icon.svg
#
# Os do jogo caem na RAIZ do repo, ao lado do index.html: o README promete
# que o jogo abre direto do disco, sem servidor, e em file:// um caminho
# absoluto ("/favicon.ico") aponta para a raiz do sistema de arquivos. Com
# os arquivos ao lado do HTML, o caminho relativo funciona nos dois mundos.
#
# Rode isto SÓ quando mexer num SVG. O resultado é commitado justamente para
# o build-deploy.sh continuar sendo bash + awk puro, sem dependência externa
# nenhuma no caminho do deploy.
set -euo pipefail

cd "$(dirname "$0")/.."        # roda a partir da raiz do projeto

for cmd in rsvg-convert magick; do
  command -v "$cmd" >/dev/null || {
    echo "✗ falta '$cmd' (pacotes: librsvg, imagemagick)" >&2; exit 1; }
done

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

# $1 = svg de entrada, $2 = pasta de saída
gerar() {
  local svg="$1" dest="$2"

  # Cada tamanho é rasterizado pelo rsvg-convert e só depois empacotado no
  # .ico pelo magick. Deixar o ImageMagick rasterizar o SVG sozinho passa
  # pelo delegate interno dele, que varia de máquina para máquina.
  for s in 16 32 48; do
    rsvg-convert -w "$s" -h "$s" "$svg" -o "$tmp/$s.png"
  done
  magick "$tmp/16.png" "$tmp/32.png" "$tmp/48.png" "$dest/favicon.ico"

  # 180×180 é o tamanho que o iOS pede. Opaco e sem margem: o iOS aplica o
  # arredondamento e a sombra por conta própria, e alpha na borda vira
  # franja preta na tela inicial.
  rsvg-convert -w 180 -h 180 "$svg" -o "$tmp/atouch.png"
  magick "$tmp/atouch.png" -background none -alpha remove -alpha off \
         "$dest/apple-touch-icon.png"
}

echo "→ site do texto (icons/doc/) ..."
gerar icons/doc/icon.svg icons/doc

echo "→ site do jogo (raiz do repo) ..."
gerar icons/jogo/icon.svg .
cp icons/jogo/icon.svg ./icon.svg     # o SVG também é servido, não só a fonte

echo
echo "✓ Pronto!"
ls -l favicon.ico icon.svg apple-touch-icon.png \
      icons/doc/favicon.ico icons/doc/icon.svg icons/doc/apple-touch-icon.png
echo
echo "Para conferir o 16×16 — o tamanho que quase todo mundo vê:"
echo "  magick favicon.ico[0] -filter point -resize 800% /tmp/icone-jogo.png"
