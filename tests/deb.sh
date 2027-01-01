#!/usr/bin/env bash
# Installe le paquet .deb, ouvre la boîte comme le ferait l'icône du menu, vérifie qu'elle s'affiche, puis désinstalle.
set -u; f=$(realpath "$1"); d=$(mktemp -d); sudo apt-get update > /dev/null; sudo apt-get install -y "$f" > "$d/i.txt" 2>&1 || { tail -20 "$d/i.txt"; echo "::error::Le paquet ne s'installe pas"; exit 1; }
XDG_CONFIG_HOME=$d xvfb-run -a -s "-screen 0 1600x900x24" /usr/bin/anijos --remote-debugging-port=9334 > "$d/journal.txt" 2>&1 & p=$!; bon=1
for i in $(seq 1 40); do sleep 1; if curl -s http://127.0.0.1:9334/json 2>/dev/null | grep -q "anijos://boite/index.html"; then echo "::notice::Paquet .deb : la boîte est ouverte après ${i} s"; bon=0; break; fi; done
[ $bon = 0 ] || { cat "$d/journal.txt"; echo "::error::La boîte du paquet .deb ne s'est pas ouverte : $(tail -c 1500 "$d/journal.txt" | tr '\n' ' ')"; }
kill $p; pkill -f /opt/ANIJOS/; sleep 1; sudo apt-get remove -y anijos > /dev/null 2>&1; [ ! -e /opt/ANIJOS ] || { echo "::error::La désinstallation laisse des fichiers"; bon=1; }; exit $bon
