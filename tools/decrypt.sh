#!/usr/bin/env bash
# swarm-export.yml のジョブのログから、チェックインの JSON を取り出す。
#   使い方: tools/decrypt.sh <ジョブのログ> <秘密鍵 priv.pem> <出力の checkins.json>
#   ログは gh api repos/takasa5/my_room/actions/jobs/<job id>/logs > log.txt で取る
set -euo pipefail
log=$1 key=$2 out=$3
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
grab() { awk -v b="$1_BEGIN" -v e="$1_END" '$NF==b{f=1;next} $NF==e{f=0} f' "$log" | sed 's/^[^ ]* //' | grep -v '^echo' | head -1; }
grab KEY | base64 -d > "$tmp/k.enc"
grab DATA | base64 -d > "$tmp/d.enc"
openssl pkeyutl -decrypt -inkey "$key" -pkeyopt rsa_padding_mode:oaep -in "$tmp/k.enc" -out "$tmp/k.bin"
openssl enc -d -aes-256-cbc -pbkdf2 -pass file:"$tmp/k.bin" -in "$tmp/d.enc" | gunzip > "$out"
echo "$(python3 -I -c "import json,sys;print(len(json.load(open(sys.argv[1]))))" "$out") 件を $out に書いた"
