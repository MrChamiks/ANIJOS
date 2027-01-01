#!/usr/bin/env bash
# Range le compte rendu (/tmp/r) dans une branche à part, lisible sans compte GitHub : essai-resultat-<nom>.
echo "essai ${GITHUB_SHA:0:7}" >> /tmp/r/resultat.txt; t=$(cat /tmp/r/resultat.txt); echo "::notice::${t//$'\n'/%0A}"; git config user.name essais; git config user.email essais@users.noreply.github.com; git checkout -q --orphan r; git rm -rqf .; cp /tmp/r/* .; git add -f $(ls /tmp/r); git commit -qm resultat; git push -qf origin "HEAD:refs/heads/essai-resultat-$1"
