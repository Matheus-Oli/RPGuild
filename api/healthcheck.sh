#!/bin/bash
# GET /health sem curl (a imagem aspnet não traz): abre o TCP do bash e confere se a primeira linha é "200".
exec 3<>/dev/tcp/127.0.0.1/8080 || exit 1
printf 'GET /health HTTP/1.0\r\nHost: localhost\r\n\r\n' >&3
read -r -t 4 linha <&3 || exit 1
[[ "$linha" == *" 200"* ]]
