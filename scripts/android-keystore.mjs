import { existsSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const keyDir = path.join(root, 'release', 'keys');
const keyFile = path.join(keyDir, 'florivow-upload-key.jks');
const candidates = [
  process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'keytool.exe' : 'keytool') : null,
  process.platform === 'win32' ? 'keytool.exe' : 'keytool',
].filter(Boolean);

if (existsSync(keyFile)) {
  console.error('\nUpload key already exists at release/keys/florivow-upload-key.jks. It was NOT replaced. Back it up securely.\n');
  process.exit(1);
}
mkdirSync(keyDir, { recursive: true });
let command = candidates.find(candidate => candidate.includes(path.sep) ? existsSync(candidate) : true);
if (!command) command = candidates.at(-1);

console.log('\nCreating the Florivow Play upload key.');
console.log('Keytool will ask for a strong keystore password and certificate details.');
console.log('Keep the .jks file and passwords in a secure password manager/offline backup.\n');

const result = spawnSync(command, [
  '-genkeypair', '-v',
  '-keystore', keyFile,
  '-alias', 'florivow-upload',
  '-keyalg', 'RSA',
  '-keysize', '2048',
  '-validity', '10000',
], { cwd: root, stdio: 'inherit', shell: false });

if (result.error || result.status !== 0) {
  console.error('\nCould not create the upload key. Ensure a JDK is installed and keytool is available.');
  if (result.error) console.error(result.error.message);
  process.exit(result.status || 1);
}
console.log('\nUpload key created. Next:');
console.log('  1. Copy release/keystore.properties.example to android/keystore.properties');
console.log('  2. Enter the keystore and key passwords you just chose');
console.log('  3. Back up release/keys/florivow-upload-key.jks somewhere outside this PC');
console.log('  4. Run npm run release:prepare');
