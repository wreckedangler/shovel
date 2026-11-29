// Erzeugt den Einstiegspunkt der Edge Function "verify" für die Bereitstellung:
// Die Engine wird vom aktuellen Commit über jsDelivr geladen (Repo ist öffentlich), damit nur eine kleine Datei hochgeladen wird.
// Nach jedem Release mit Engine-Änderungen neu erzeugen und bereitstellen.
import { readFileSync, writeFileSync } from 'fs';
import { execSync } from 'child_process';
const sha = execSync('git rev-parse HEAD').toString().trim();
const src = readFileSync('supabase/functions/verify/index.ts', 'utf8')
  .replace(/from '\.\/engine\/([a-z0-9-]+\.js)'/g, `from 'https://cdn.jsdelivr.net/gh/wreckedangler/shovel@${sha}/src/$1'`);
writeFileSync('/tmp/verify-index.ts', src);
console.log('/tmp/verify-index.ts für Commit', sha);
