#!/usr/bin/env bash
# Ouvre l'AppImage comme le ferait un double-clic et vérifie que la boîte s'affiche.
set -u; f=$(realpath "$1"); chmod +x "$f"; d=$(mktemp -d)
XDG_CONFIG_HOME=$d xvfb-run -a -s "-screen 0 1600x900x24" "$f" --remote-debugging-port=9333 > "$d/journal.txt" 2>&1 & p=$!
for i in $(seq 1 40); do sleep 1; if curl -s http://127.0.0.1:9333/json 2>/dev/null | grep -q "anijos://boite/index.html"; then echo "::notice::La boîte est ouverte après ${i} s"; kill $p; exit 0; fi; done
cat "$d/journal.txt"; echo "::error::La boîte ne s'est pas ouverte : $(tail -c 1500 "$d/journal.txt" | tr '\n' ' ')"; kill $p; exit 1
