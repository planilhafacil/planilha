#!/bin/bash
# uso: render_all.sh <projeto> <saida> [ids...]
P=$1; O=$2; shift 2
mkdir -p $O
IDS=${@:-hoplita centauro aracne automato sombra harpia feiticeira tritao filhote_hidra minotauro medusa hidra ciclope pedra}
cd /tmp/claude-0/s/384451243362/scratchpad/olimpo-tools
for id in $IDS; do
  timeout 120 npx mct render model olimpo_$id.geo.json $O/$id.png -i $P --no-vanilla --width 512 --height 512 ${VIEW:+--view $VIEW} >/dev/null 2>&1 && echo "ok $id" || echo "FALHOU $id"
done
