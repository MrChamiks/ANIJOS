#!/usr/bin/env bash
# Dans une vraie machine Ubuntu (voir .github/workflows/linux.yml) : installe le bureau complet en français, ouvre la session de « mamie »,
# puis essaie l'AppImage, le paquet .deb, la mise à jour avec le mot de passe, et la désinstallation.
S=/sortie; export DEBIAN_FRONTEND=noninteractive
session() { systemd-run -q --user -M mamie@ --pipe --wait -p KillMode=process -p LimitCORE=0 /sortie/node /tests/linux-bureau.cjs "$@"; }
case "$1" in
installer)
  apt-get update > /dev/null; apt-get install -y ubuntu-desktop-minimal language-pack-fr language-pack-gnome-fr file curl x11-utils desktop-file-utils > /tmp/i.log 2>&1 || { tail -5 /tmp/i.log; echo "LE BUREAU NE S'INSTALLE PAS"; exit 1; }
  update-locale LANG=fr_FR.UTF-8 LANGUAGE=fr_FR:fr; useradd -m -s /bin/bash -G sudo mamie; echo 'mamie:bureau' | chpasswd; mkdir -p /home/mamie/.config /home/mamie/Téléchargements; echo yes > /home/mamie/.config/gnome-initial-setup-done; printf '[daemon]\nAutomaticLoginEnable=true\nAutomaticLogin=mamie\n' > /etc/gdm3/custom.conf
  cp $S/*.AppImage $S/*.deb /home/mamie/Téléchargements/; chmod +x /home/mamie/Téléchargements/*.AppImage $S/node; chown -R mamie: /home/mamie; systemctl set-default graphical.target > /dev/null 2>&1;;
bureau)
  . /etc/os-release; echo "$PRETTY_NAME, noyau $(uname -r)"; for i in $(seq 1 60); do pgrep -u mamie -x gnome-shell > /dev/null && break; sleep 2; done; sleep 15; pgrep -u mamie -x gnome-shell > /dev/null && echo "bureau GNOME ouvert" || { echo "pas de bureau"; journalctl -b -u gdm3 | tail -5; };;
logitheque) snap install snap-store > /tmp/s.log 2>&1; echo "logithèque : code $?, $(snap list snap-store 2>/dev/null | tail -1)";; # fournie d'office sur une Ubuntu installée normalement
essayer)
  bash "$0" bureau; dmesg -C; T=/home/mamie/Téléchargements; D=$(ls $T/*.deb); echo "## AppImage"; session ouvrir "AppImage" $T/nouvelle.AppImage
  echo "## paquet .deb"; dpkg-deb -f "$D" Package Version Depends Maintainer Description; apt-get install -y "$D" > /tmp/d.log 2>&1; echo "installation : code $?"; grep -iE "error|erreur|warn|skipping|impossible" /tmp/d.log | head -5
  ls -l /opt/ANIJOS/chrome-sandbox /opt/ANIJOS/anijos | cut -c1-60; cat /opt/ANIJOS/resources/package-type; echo; grep -c anijos /sys/kernel/security/apparmor/profiles; desktop-file-validate /usr/share/applications/anijos.desktop; grep -E "^(Exec|StartupWMClass|Icon|Categories)" /usr/share/applications/anijos.desktop
  session ouvrir "par défaut" /opt/ANIJOS/anijos; session ouvrir "par le menu (/usr/bin)" /usr/bin/anijos; session ouvrir "Wayland" /opt/ANIJOS/anijos --ozone-platform=wayland; session ouvrir "sans carte graphique" /opt/ANIJOS/anijos --disable-gpu
  echo "journal du noyau :"; dmesg | grep -iE "segfault|traps:|anijos" | sed "s/^\[[^]]*\] //; s/audit: type=1400 audit([^)]*): //" | sort | uniq -c | sort -rn | head -10 | cut -c1-260;;
maj)
  echo "## mise à jour"; cd $S/maj; (setsid python3 -m http.server 8765 --bind 127.0.0.1 > /dev/null 2>&1 &); cat /opt/ANIJOS/resources/app-update.yml; printf 'provider: generic\nurl: http://127.0.0.1:8765\nupdaterCacheDirName: anijos-updater\n' > /opt/ANIJOS/resources/app-update.yml; session jusqu-au-mot-de-passe;;
apres) session apres "$2";;
double-clic)
  echo "## double-clic sur le .deb"; systemd-run -q --user -M mamie@ --pipe --wait -p KillMode=process bash -c 'echo "ouvert par : $(xdg-mime query default application/vnd.debian.binary-package)"; gio open ~/Téléchargements/*.deb 2>&1 | head -3';;
apres-le-clic) for i in $(seq 1 60); do dpkg -s anijos 2>/dev/null | grep -q 'ok installed' && break; sleep 2; done; echo "installé par le Centre d'applications : $(dpkg-query -W -f '${Status} ${Version}' anijos 2>&1)"; session ouvrir "installée par le Centre d'applications" /opt/ANIJOS/anijos;;
enlever) pkill -i -u mamie anijos; sleep 2; apt-get remove -y anijos > /tmp/r.log 2>&1; echo "## désinstallation : code $?, reste : $(ls -d /opt/ANIJOS /usr/bin/anijos /etc/apparmor.d/anijos /usr/share/applications/anijos.desktop 2>/dev/null | tr '\n' ' ')";;
esac
exit 0
