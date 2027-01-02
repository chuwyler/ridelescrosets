#!/usr/bin/env bash
# Run from a trusted checkout or extracted release, outside the web root.
set -euo pipefail
set +x
umask 077
die(){ printf 'Stopped: %s\n' "$*" >&2; exit 1; }
dest=${1-}
while [[ $dest == */ ]]; do dest=${dest%/}; done
[[ $# == 1 && $dest == /*/ride ]] || die 'Usage: bash install.sh /absolute/path/to/ride'
(( EUID != 0 )) || die 'Use the hosting account, without sudo.'
here=$(cd -- "$(dirname -- "$0")" && pwd -P)
src=$here/docs
[[ -f $src/api/index.php ]] || src=$here/ride
url=${RIDE_URL:-https://arrharrplanachaux.ch/ride}
url=${url%/}
[[ $url =~ ^https://[A-Za-z0-9.-]+(:[0-9]+)?/ride$ || $url =~ ^http://127\.0\.0\.1:[0-9]+/ride$ ]] || die 'Expected https://your-domain/ride'
php=${PHP_BIN:-php}
command -v curl >/dev/null || die 'curl is required'
"$php" -r 'exit(PHP_VERSION_ID>=80300 && PHP_SAPI==="cli" ? 0 : 1);' || die 'Set PHP_BIN to a PHP 8.3+ CLI executable.'
"$php" -l "$src/api/index.php"
[[ -d ${dest%/*} && ! -L $dest ]] || die 'Check the web root and use a real ride directory.'
[[ ! -e $dest ]] || [[ -d $dest && ! $dest -ef $src ]] || die 'Choose a separate deployment directory.'
files=(data/.htaccess .htaccess api/index.php admin/.htaccess admin/desk.js admin/index.html LICENSE LEAFLET-LICENSE.txt THREE-LICENSE.txt NOTICES.md pistes.json roads.json index.html)
for path in data admin api "${files[@]}" data/admin.hash; do
  [[ ! -L $dest/$path ]] || die "Refusing symlink $path"
done
for path in "${files[@]}"; do
  [[ -f $src/$path && ! -L $src/$path ]] || die "Missing release file $path"
  [[ ! -d $dest/$path ]] || die "Unexpected directory $path"
  if [[ $path == *.htaccess && -e $dest/$path ]]; then
    cmp -s "$src/$path" "$dest/$path" || die "Custom $path found. Back it up and review before replacing."
  fi
done
printf 'Installing %s at %s\n' "$url" "$dest"
for path in "$dest" "$dest/admin" "$dest/api"; do
  [[ -d $path ]] || mkdir -m 755 "$path"
done
[[ -d $dest/data ]] || mkdir -m 700 "$dest/data"
[[ -w $dest/data ]] || die 'The hosting account needs write access to data/.'
tmp='' probe='' private=''
cleanup(){
  for f in "$tmp" "$probe" "$private"; do
    if [[ -n $f ]]; then unlink "$f" || true; fi
  done
}
trap cleanup EXIT
publish(){
  local file=$1
  tmp=$(mktemp "$dest/$file.XXXXXXXX.tmp")
  cat "$src/$file" > "$tmp"
  chmod 644 "$tmp"
  mv -f "$tmp" "$dest/$file"
  tmp=''
}
publish data/.htaccess
publish .htaccess
# Confirm that the URL maps to THIS installation and Apache actually denies data.
probe=$(mktemp "$dest/ride-check-XXXXXXXX")
nonce=$("$php" -r 'echo bin2hex(random_bytes(24));')
printf '%s' "$nonce" > "$probe"
chmod 644 "$probe"
private=$(mktemp "$dest/data/ride-check-XXXXXXXX.json")
printf "{}" > "$private"
chmod 644 "$private"
http(){ curl -q -sS --max-time 20 --connect-timeout 8 "$@"; }
[[ $(http "$url/${probe##*/}") == "$nonce" ]] || die 'URL does not serve this directory. Check RIDE_URL and Apache.'
[[ $(http -o /dev/null -w '%{http_code}' "$url/data/${private##*/}") == 403 ]] || die 'Apache did not deny data access. Check AllowOverride.'
publish api/index.php
[[ $(http -o /dev/null -w '%{http_code}' "$url/api/") == 405 ]] || die 'PHP API check failed. Check DirectoryIndex and PHP handling.'
# A leave for a random unused token verifies locking and state writes without creating a player.
http -f -H 'Content-Type: application/json' -H 'X-Ride: 1' --data "{\"op\":\"leave\",\"token\":\"$nonce\"}" "$url/api/" |
  "$php" -r '$d=json_decode(stream_get_contents(STDIN),true);exit(isset($d["epoch"],$d["online"])?0:1);' || die 'PHP cannot save state. Check PHP user and data permissions.'
if [[ ! -s $dest/data/admin.hash ]]; then
  IFS= read -rs -p 'New admin password (16–64 bytes, blank disables admin): ' pass
  printf '\n'
  if [[ -n $pass ]]; then
    IFS= read -rs -p 'Repeat password: ' again
    printf '\n'
    [[ $pass == "$again" ]] || die 'Passwords differ. Run the installer again.'
    tmp=$(mktemp "$dest/data/password.XXXXXXXX.tmp")
    printf '%s' "$pass" | "$php" -r '$s=stream_get_contents(STDIN);if(strlen($s)<16||strlen($s)>64)exit(1);echo password_hash($s,PASSWORD_DEFAULT);' > "$tmp" || die 'Use 16–64 bytes. Run again.'
    unset pass again
    mv -f "$tmp" "$dest/data/admin.hash"
    tmp=''
  fi
fi
if [[ -f $src/no_limit_custom.mp3 && ! -e $dest/no_limit_custom.mp3 && ! -L $dest/no_limit_custom.mp3 ]]; then
  publish no_limit_custom.mp3
fi
for path in "${files[@]:3}"; do publish "$path"; done
printf 'Game installed at %s/\n' "$url"
if [[ -s $dest/data/admin.hash ]]; then printf 'Admin dashboard %s/admin/\n' "$url"; fi
