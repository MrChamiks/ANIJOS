#!/usr/bin/env bash
# Sur un ordinateur Linux de GitHub : démarre une machine Ubuntu neuve, y installe le bureau en français et joue les essais de linux-bureau.sh.
# Usage : linux-machine.sh noble|resolute|stonking tout|double-clic   (24.04, 26.04, 26.10). Résultat : /tmp/r (texte et images).
set +e; u=$1; quoi=$2; : > resultat.txt
sudo apt-get update > /dev/null; sudo apt-get install -y qemu-system-x86 qemu-utils cloud-image-utils imagemagick socat > /dev/null; sudo chmod 666 /dev/kvm
curl -sL -o d.img https://cloud-images.ubuntu.com/$u/current/$u-server-cloudimg-amd64.img; qemu-img resize d.img +20G
ssh-keygen -q -t ed25519 -N '' -f cle; printf '#cloud-config\nusers:\n  - name: essai\n    sudo: ALL=(ALL) NOPASSWD:ALL\n    shell: /bin/bash\n    ssh_authorized_keys:\n      - %s\n' "$(cat cle.pub)" > u.yml; cloud-localds graine.img u.yml
qemu-system-x86_64 -enable-kvm -cpu host -smp 4 -m 10G -drive file=d.img,if=virtio -drive file=graine.img,if=virtio,format=raw -nic user,model=virtio,hostfwd=tcp::2222-:22 -device virtio-vga,xres=1920,yres=1080 -vga none -display none -monitor unix:moniteur,server,nowait -daemonize
O="-i cle -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR -o ConnectTimeout=5"; dans() { timeout "$1" ssh $O -p 2222 essai@127.0.0.1 "$2"; }; pret() { for i in $(seq 1 90); do dans 10 true 2>/dev/null && return; sleep 2; done; }
n=10; vue() { n=$((n+1)); echo "screendump $PWD/vue-$n-$1.ppm" | socat - unix:moniteur > /dev/null; sleep 1; }; touche() { echo "sendkey $1" | socat - unix:moniteur > /dev/null; sleep .3; }; b() { dans "$1" "sudo bash /tests/linux-bureau.sh $2" 2>&1 | tee -a resultat.txt; }
motdepasse() { for t in b u r e a u; do touche $t; done; vue tape; touche ret; }
pret; dans 300 'sudo cloud-init status --wait > /dev/null; sudo mkdir -p /sortie /tests; sudo chmod 777 /sortie /tests'
scp -r $O -P 2222 sortie/* essai@127.0.0.1:/sortie/; scp $O -P 2222 tests/linux-bureau.* essai@127.0.0.1:/tests/
b 1200 installer; [ $quoi = double-clic ] && b 400 logitheque; dans 20 'sudo reboot'; sleep 15; pret
if [ $quoi = double-clic ]; then b 120 bureau; b 90 double-clic; for i in 1 2; do sleep 15; vue ouvert; done; b 200 installer-comme-le-centre; b 60 enlever
else b 600 essayer; b 240 maj; vue mot-de-passe; motdepasse; sleep 4; vue pendant; b 200 'apres 1.0.99'; vue apres; b 60 enlever; fi
mkdir -p /tmp/r; cp resultat.txt /tmp/r/; montage vue-*.ppm -resize 1200x -tile 2x -geometry +4+4 /tmp/r/vues.jpg
