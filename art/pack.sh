#!/bin/sh
# Rebuild the intro artwork from the project root with Blender and ImageMagick.
set -eu
mkdir -p art/renders
if [ "${1:-}" != "--pack-only" ]; then
  for scene in die props roll; do
    blender -b -t 2 -P art/opening.py -- "$scene"
  done
fi
# Each cell has a transparent margin, including at the widest turn.
montage art/renders/roll??.png -tile 7x6 -background none -geometry 224x224+0+0 art/renders/sheet.png
convert art/renders/sheet.png -channel RGBA -blur 0x0.64 +channel -quality 74 public/tumble.webp
for name in die ace meeple pawn coin chip; do
  width=360
  case $name in
    die) width=672 ;;
    ace) width=468 ;;
    coin) width=216 ;;
  esac
  convert "art/renders/$name.png" -channel RGBA -blur 0x0.64 +channel -resize "${width}x$width" -quality 89 "public/intro-$name.webp"
done
