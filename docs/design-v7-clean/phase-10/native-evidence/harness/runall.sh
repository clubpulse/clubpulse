#!/bin/bash
# Captures the RN-web preview (NOT native) for baseline (3410) and final (3411), per role.
cd /tmp/rnweb
declare -A L
L[signed-out]='[["sign-in","/auth/sign-in"],["sign-up","/auth/sign-up"],["forgot-password","/auth/forgot-password"]]'
L[player]='[["profile","/profile"],["wallet","/wallet"],["launch-scores","/launch-scores"],["checkin","/checkin"],["quiz","/quiz"],["my-progress","/my-progress"],["badges","/badges"],["replay","/replay"],["messages","/messages"],["development","/development"],["net-challenges","/net-challenges"],["sporting-soul","/sporting-soul"],["home-webview-shell","/"],["analysis-webview-shell","/technique"]]'
L[coach]='[["coaching","/coaching"],["coaches","/coaches"],["my-students","/my-students"],["player-progress","/player-progress"],["qualifications","/qualifications"],["sessions","/sessions"],["clips","/clips"]]'
L[parent]='[["children","/children"],["parent-controls","/parent-controls"],["register-child","/register-child"],["report-concern","/report-concern"],["safety","/safety"],["progress","/progress"]]'
L[admin]='[["club","/club"],["shifts","/shifts"],["welfare","/welfare"],["safeguarding-queue","/safeguarding-queue"],["post-shift","/post-shift"]]'
for set in base:3410 after:3411; do
  name=${set%%:*}; port=${set##*:}
  for role in signed-out player coach parent admin; do
    r=$role; [ "$role" = "signed-out" ] && r=""
    ROLE=$r WAIT=4500 python3 shot.py http://127.0.0.1:$port /tmp/rnweb/out/$name/$role "${L[$role]}" 320,390,430,768 >> /tmp/rnweb/out/$name.log 2>&1
  done
done
echo FINISHED >> /tmp/rnweb/out/done.txt
