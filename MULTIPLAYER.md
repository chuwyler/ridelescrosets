# Les Crosets on Apache

Use a supported and patched PHP 8.3+ release on Apache 2.4 with HTTPS and local storage supporting flock and atomic rename. No database, Node service, cron or WebSocket daemon is required.

## SSH installation and updates

Run from the repository or the extracted SSH release outside the web root. Use your regular hosting account. Replace the example destination with the absolute directory served at https://arrharrplanachaux.ch/ride/. Back up any existing custom index first.

```bash
bash install.sh "$HOME/public_html/ride"
```

The script creates ride/ if necessary, checks Apache access restrictions and PHP state writes, then offers a hidden admin password prompt. Leave it blank to disable admin access. Existing passwords are kept. The server must be able to reach its public HTTPS address and PHP should run as your hosting user. If needed, prefix the command with PHP_BIN=/path/to/php83 or RIDE_URL=https://your-domain.example/ride.

For updates run `git pull --ff-only` in the checkout and repeat the command, or extract a fresh release and run its script. Only managed files are replaced. Custom .htaccess files stop installation for review. The script replaces files individually, so if interrupted, correct the reported problem and rerun. Keep the installer and repository outside the public directory.

## Manual installation

1. Serve the contents of docs/ as /ride/ on your domain, including all three hidden .htaccess files. The release archive already has this layout. Replace the old iframe index. Keep your music file in place. Keep the Git checkout outside the public directory or point the server at docs/ only. Never serve .git, source or tools. GitHub Pages cannot execute PHP.
2. Give PHP write permission only to ride/data/, ideally owned by the PHP user with mode 0700. The application files and Apache configuration should be read-only to PHP where hosting allows. Do not use chmod 777. Disable PHP execution in the data directory in Apache if you control its server config. Enable AllowOverride AuthConfig and Indexes for the supplied rules, or AllowOverride All. Disable directory indexes. Use HTTPS only and set a server request body limit of 4096 bytes on the API if possible.
3. Verify https://arrharrplanachaux.ch/ride/data/world.json returns HTTP 403 even before the file exists. If it does not, stop and correct the Apache configuration. GET /ride/api/ should return 405, never PHP source. Use two browser tabs to test joining. Both should show 2 online. If the API fails, players remain in solo mode and retry.
4. Optional admin access is disabled until you create data/admin.hash. In Bash inside the deployed ride/ directory, as the account that owns data/, run

```bash
umask 077
read -rs -p 'New admin password: ' secret
printf '\n'
printf '%s' "$secret" | php -r '$p=stream_get_contents(STDIN); if(strlen($p)<16 || strlen($p)>64) exit("Use 16–64 bytes"); if(!file_put_contents("data/admin.hash",password_hash($p,PASSWORD_DEFAULT),LOCK_EX))exit("Write failed");'
unset secret
```

Alternatively generate the hash locally with PHP and upload only the hash file into data/. Use a unique random password. Open /ride/admin/ and sign in. Rotate by replacing the hash. Delete the hash to disable admin access. Passwords travel in HTTPS POST bodies and are held only in page memory. Avoid logging bodies.

## Operations

Keep data/ during updates. No credentials or runtime files are in the archive. Sessions expire after 12 seconds without a heartbeat. Each browser tab joins independently. Names are public and not reserved. The dashboard counts sessions rather than unique individuals. A kick blocks the current session for 15 minutes. This is not an account ban. There is no player collision or server-side anti-cheat. Time of day remains local.

The server retains up to 128 pages of 512 movement segments. Clients replay up to 48 hours of available segments. Busy days can evict older segments sooner. Filtered records remain on disk until overwritten or cleared by Fresh snowfall. Snow piles are reconstructed from sampled blade movement and can vary slightly. The dashboard keeps up to 30 active UTC days of aggregate distance and session counts. A request-rate limit helps with bursts but is not DDoS protection. The backend is intended for small groups and caps active sessions at 16.

The game source builds with npm run pages. The PHP API and dashboard are maintained directly under docs/. Publish only docs/ and preserve hidden files.

## Cabin audio

Place your supplied no_limit_custom.mp3 alongside the deployed index.html. The installer copies the local file from docs/ or the private release only when the destination is missing. It is deliberately excluded from Git. The game loads it from the same origin.

## Riding together

Approach the same chair loading lane together on skis or a snowboard. For the Ripaille T-bar or the Champéry cable car, each rider presses E at the same station. Check the rider count and countdown on the HUD. Join before the last second of boarding. The first departure takes about six seconds for chairs and T-bars or eight seconds for the cable car.

The T-bar takes two riders, Crosets takes eight, other chairs take five and the cable car takes up to sixteen. A full chair or bar sends the next rider to the following carrier. The platter stays single. The gondola leader can toggle 10× for the group with E. If they leave, the lowest occupied place takes control.

Update the PHP API and game together and reload all clients. Shared trips require the PHP server. To test locally, run `node tools/check-lifts.mjs` against a disposable installation at http://127.0.0.1:8282/.

## Admin session history

Sign in at /ride/admin/ and filter Session history by nickname to see individual visits and combined rider time. Times use Europe/Zurich, including summer time. Nicknames are self-selected and may be shared. Durations measure the interval between the first and last accepted updates, including stops. Leaving, a kick, a nickname or mode change, or more than 12 seconds without updates ends a visit. Walking and riding lifts keep the previous ride mode.

The server saves the latest 1,000 completed visits within 30 days in protected data/sessions.json. Expired entries are pruned on subsequent requests. Only authenticated admins receive history. Fresh snowfall leaves these records intact. Visits completed before installation have no individual history.

For local checks only, set TEST_ADMIN to the disposable server's password and run node tools/check-sessions.mjs with Apache on 127.0.0.1:8282 and Chromium installed.
