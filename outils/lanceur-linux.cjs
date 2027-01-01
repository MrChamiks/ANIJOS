// Pour l'AppImage et le paquet .deb : le programme est ouvert par un petit script qui choisit l'affichage le plus sûr (X11, fourni par tous les
// bureaux) et, si la boîte plante dans les premières secondes, la rouvre sans la carte graphique.
// Ce choix est retenu trente jours, puis la carte graphique est essayée de nouveau.
const fs = require('fs'), path = require('path');
const SCRIPT = `#!/bin/bash
ici="$(dirname "$(readlink -f "$0")")"; memo="\${XDG_CONFIG_HOME:-$HOME/.config}/anijos-sans-carte-graphique"; choix=()
case " $* " in *--ozone-platform*) ;; *) [ -n "$DISPLAY" ] && choix+=(--ozone-platform=x11) ;; esac
if [ -n "$(find "$memo" -mtime -30 2>/dev/null)" ]; then exec "$ici/NOM-programme" "\${choix[@]}" --disable-gpu "$@"; fi
arret=; trap 'arret=1' TERM INT HUP # arrêtée exprès (fermeture de session…) : on ne la rouvre pas
debut=$SECONDS; "$ici/NOM-programme" "\${choix[@]}" "$@"; code=$?
# 132 à 139 : instruction interdite, arrêt brutal, erreur de segmentation…
if [ -z "$arret" ] && [ $code -ge 132 ] && [ $code -le 139 ] && [ $code -ne 137 ] && [ $((SECONDS - debut)) -lt 20 ]; then
  echo "ANIJOS s'est fermé tout seul (code $code). Nouvel essai sans la carte graphique." >&2
  debut=$SECONDS; "$ici/NOM-programme" "\${choix[@]}" --disable-gpu "$@"; suite=$?
  if [ $suite -lt 132 ] || [ $((SECONDS - debut)) -ge 20 ]; then mkdir -p "$(dirname "$memo")"; : > "$memo"; fi; exit $suite
fi
exit $code
`;
module.exports = async c => { if (c.electronPlatformName !== 'linux') return; const nom = c.packager.executableName, f = path.join(c.appOutDir, nom); fs.renameSync(f, f + '-programme'); fs.writeFileSync(f, SCRIPT.replaceAll('NOM', nom), { mode: 0o755 }); };
