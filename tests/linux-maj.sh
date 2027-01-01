#!/usr/bin/env bash
# Mise à jour du .deb puis de l'AppImage, de la version de sortie/ à la fausse 1.0.99 de sortie/maj/ servie sur place.
export USER=$(id -un) DISPLAY=:7; N=$PWD/sortie/node; T=$PWD/tests/linux-bureau.cjs; chmod +x "$N"; U='provider: generic\nurl: http://127.0.0.1:8765\nupdaterCacheDirName: anijos-updater\n'
sudo apt-get update > /dev/null; sudo apt-get install -y x11-utils ./sortie/*.deb > /dev/null 2>&1; (cd sortie/maj; setsid python3 -m http.server 8765 --bind 127.0.0.1 > /dev/null 2>&1 &); Xvfb :7 -screen 0 1600x900x24 > /dev/null 2>&1 & sleep 2
echo "## paquet .deb $(dpkg-query -W -f '${Version}' anijos)"; printf "$U" | sudo tee /opt/ANIJOS/resources/app-update.yml > /dev/null; timeout 60 "$N" "$T" mettre-a-jour; timeout 60 "$N" "$T" apres 1.0.99; pkill -i anijos; sleep 2; timeout 90 "$N" "$T" ouvrir "la nouvelle version, ouverte normalement" /opt/ANIJOS/anijos
echo "## AppImage"; d=$(mktemp -d); cp sortie/nouvelle.AppImage "$d/ANIJOS-1.0.1.AppImage"; chmod +x "$d"/*.AppImage; cd "$d"; ./ANIJOS-1.0.1.AppImage --appimage-extract > /dev/null; printf "$U" > squashfs-root/resources/app-update.yml
printf '#!/bin/bash\nAPPIMAGE=%s/ANIJOS-1.0.1.AppImage exec %s/squashfs-root/AppRun "$@"\n' "$d" "$d" > ouvrir; chmod +x ouvrir; timeout 60 "$N" "$T" mettre-a-jour "$d/ouvrir"; timeout 60 "$N" "$T" apres 1.0.99 "$d/ANIJOS-1.0.99.AppImage"; ls "$d"; pkill -i anijos
echo "--- journal"; grep -v dbus /tmp/journal.txt | tail -12 | cut -c1-250; sudo dmesg | grep -iE "traps|segfault" | tail -5; exit 0
