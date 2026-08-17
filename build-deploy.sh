#!/usr/bin/env bash
# Prepara as pastas de upload manual no Netlify — uma por site:
#   deploy/      → o jogo   (cintra-missao-china-o-jogo.netlify.app)
#   deploy-doc/  → o texto  (cintra-missao-china.netlify.app)
# Os dois se referenciam: o jogo leva ao relatório na tela de título e no
# fim da introdução; o relatório traz uma nota discreta no rodapé.
set -euo pipefail

cd "$(dirname "$0")"           # roda a partir da raiz do projeto
OUT="deploy"
DOC="deploy-doc"

# O smoke roda ANTES de tudo, e o motivo é a própria história deste projeto.
# Quando o relatório muda de versão, o autor insere teses no meio e todas as
# âncoras a partir dali mudam de dono — aconteceu da 6.5.8 para a 7.5.5
# (quatro teses) e de novo da 7.5.5 para a 8.6.1 (cinco). Nos dois casos os
# dois sites subiriam sem um único erro visível: cada "Ler a tese completa"
# abriria o relatório, sem falha nenhuma, na tese vizinha. É o tipo de defeito
# que só aparece quando alguém clica e estranha o assunto.
echo "→ Conferindo as referências do jogo ao relatório ..."
if ! node test/smoke.js; then
  echo "✗ ERRO: o smoke falhou — não suba nada." >&2
  echo "  Se o relatório mudou de versão, comece pela tabela TESES em js/data.js." >&2
  exit 1
fi
echo

# Os ícones são checados ANTES de qualquer cópia. Sem isto o build morre no
# `cp` com um "No such file or directory" cru, que não diz o que fazer — e o
# que fazer é rodar tools/make-icons.sh.
for arq in favicon.ico icon.svg apple-touch-icon.png; do
  for origem in "$arq" "icons/doc/$arq"; do
    if [ ! -f "$origem" ]; then
      echo "✗ ERRO: falta o ícone $origem." >&2
      echo "  Rode ./tools/make-icons.sh para gerar os ícones." >&2
      exit 1
    fi
  done
done

echo "→ Limpando $OUT/ e $DOC/ ..."
rm -rf "$OUT" "$DOC"
mkdir -p "$OUT" "$DOC"

echo "→ Copiando o jogo ..."
cp index.html "$OUT"/
cp -r css     "$OUT"/
cp -r js      "$OUT"/
cp -r assets  "$OUT"/
# Ícones do jogo: já moram na raiz do repo (o index.html os referencia por
# caminho relativo, para funcionar aberto em file://), então basta copiar.
cp favicon.ico icon.svg apple-touch-icon.png "$OUT"/

# O Netlify serve index.html na raiz: o relatório vai renomeado, para o
# link do jogo cair na home do site de leitura.
#
# A nota do jogo e os ícones do site são INJETADOS aqui, e não editados
# dentro de missao-china-2026.html: aquele arquivo é o do Guilherme e é
# substituído inteiro a cada versão nova do relatório. Editá-lo à mão foi
# como a ponte para o jogo se perdeu entre a v6.5.8 e a v7.5.5.
#
# Duas injeções numa passada só, as duas ANTES do marcador: doc-head.html
# entra antes de </head> (é conteúdo do cabeçalho) e doc-nota.html antes de
# </footer> (é a última linha do rodapé). As flags garantem a primeira
# ocorrência de cada marcador — nada de reinjetar num "</head>" que apareça
# no meio de um texto sobre HTML.
#
# O rodapé é o ponto de injeção desde a 8.6.1. Antes disso a ponte era um
# banner logo abaixo do <body>, acima da capa; </footer> é tão único e tão
# estrutural quanto <body> era, e a nota deixa de disputar o topo com a
# navegação que o relatório passou a ter.
echo "→ Copiando o relatório e injetando ícones e a nota do jogo ..."
awk '
  /<\/head>/ && !feito_head {
    while ((getline linha < "doc-head.html") > 0) print linha
    close("doc-head.html")
    feito_head = 1
    print
    next
  }
  /<\/footer>/ && !feito_nota {
    while ((getline linha < "doc-nota.html") > 0) print linha
    close("doc-nota.html")
    feito_nota = 1
    print
    next
  }
  { print }
' missao-china-2026.html > "$DOC"/index.html

echo "→ Copiando os ícones do relatório ..."
cp icons/doc/favicon.ico icons/doc/icon.svg icons/doc/apple-touch-icon.png "$DOC"/

# Injeção silenciosa que não acontece é pior que erro: o site sobe sem a
# ponte e ninguém percebe. Falha alto.
if ! grep -q 'id="nota-jogo"' "$DOC"/index.html; then
  echo "✗ ERRO: a nota do jogo não foi injetada em $DOC/index.html." >&2
  echo "  Confira se missao-china-2026.html ainda tem uma tag </footer>." >&2
  exit 1
fi

# Mesma lógica para os ícones: sem eles o site sobe funcionando, só com a
# aba em branco e o log do Netlify enchendo de 404 que ninguém vai olhar.
if ! grep -q 'rel="apple-touch-icon"' "$DOC"/index.html; then
  echo "✗ ERRO: os ícones não foram injetados em $DOC/index.html." >&2
  echo "  Confira se missao-china-2026.html ainda tem uma tag </head>." >&2
  exit 1
fi

for pasta in "$OUT" "$DOC"; do
  for arq in favicon.ico icon.svg apple-touch-icon.png; do
    if [ ! -f "$pasta/$arq" ]; then
      echo "✗ ERRO: falta $pasta/$arq." >&2
      echo "  Rode ./tools/make-icons.sh para gerar os ícones." >&2
      exit 1
    fi
  done
done

echo
echo "✓ Pronto!"
find "$OUT" "$DOC" -type f | sort
echo
echo "Arraste cada pasta em https://app.netlify.com → o site correspondente"
echo "  $OUT/       → cintra-missao-china-o-jogo"
echo "  $DOC/   → cintra-missao-china"
