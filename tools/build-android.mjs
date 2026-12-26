// Makes the Android app with Google's own tools only (no Gradle).   node tools/build-android.mjs [--test]
// --test makes a version the checks can look inside. It uses the same key, so never hand it out.
import { execFileSync as run } from 'node:child_process';
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const top = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), src = path.join(top, 'android'), test = process.argv.includes('--test');
const home = path.join(os.homedir(), 'Android'), sdk = path.join(home, 'Sdk'), bt = path.join(sdk, 'build-tools/36.0.0'), jar = path.join(sdk, 'platforms/android-36/android.jar');
const jdk = path.join(home, readdirSync(home).find((n) => /^jdk-17/.test(n)), 'bin'), exe = (d, n) => path.join(d, n + (process.platform === 'win32' ? '.exe' : ''));
const { version } = JSON.parse(readFileSync(path.join(top, 'package.json'), 'utf8')), code = version.split('.').reduce((a, n) => a * 100 + +n, 0);
const out = path.join(src, 'out', test ? 'test' : 'release'), quiet = { stdio: ['ignore', 'pipe', 'inherit'] };
rmSync(out, { recursive: true, force: true }); for (const d of ['assets', 'gen', 'classes', 'dex']) mkdirSync(path.join(out, d), { recursive: true });
cpSync(path.join(top, 'app'), path.join(out, 'assets/www'), { recursive: true });

const zip = path.join(out, 'res.zip'), apk = path.join(out, 'raw.apk');
run(exe(bt, 'aapt2'), ['compile', '--dir', path.join(src, 'res'), '-o', zip], quiet);
run(exe(bt, 'aapt2'), ['link', '-I', jar, '--manifest', path.join(src, 'AndroidManifest.xml'), '--java', path.join(out, 'gen'), '-o', apk, '--min-sdk-version', '29', '--target-sdk-version', '36', '--version-code', String(code), '--version-name', version, ...(test ? ['--debug-mode'] : []), zip], quiet);
const find = (d, end) => readdirSync(d, { recursive: true }).filter((f) => f.endsWith(end)).map((f) => path.join(d, f));
run(exe(jdk, 'javac'), ['-Xlint:-options', '-source', '17', '-target', '17', '-encoding', 'UTF-8', '-classpath', jar, '-d', path.join(out, 'classes'), ...find(path.join(src, 'src'), '.java'), ...find(path.join(out, 'gen'), '.java')], quiet);
run(exe(jdk, 'java'), ['-cp', path.join(bt, 'lib/d8.jar'), 'com.android.tools.r8.D8', '--release', '--min-api', '29', '--lib', jar, '--output', path.join(out, 'dex'), ...find(path.join(out, 'classes'), '.class')], quiet);
// The pages go in with jar: on Windows aapt2 writes their folders with backslashes, which Android cannot open.
run(exe(jdk, 'jar'), ['uf', apk, '-C', path.join(out, 'dex'), 'classes.dex', '-C', out, 'assets'], quiet);

// The signing key is made once and stays in signing/, which git never sees. Every update must use the same key.
const keys = path.join(top, 'signing'), key = path.join(keys, 'animated.keystore'), pass = path.join(keys, 'keystore.properties');
if (!existsSync(key)) {
  mkdirSync(keys, { recursive: true }); const p = randomBytes(18).toString('base64url'), tmp = pass + '.tmp'; writeFileSync(pass, `password=${p}\n`); writeFileSync(tmp, p);
  run(exe(jdk, 'keytool'), ['-genkeypair', '-keystore', key, '-storetype', 'PKCS12', '-alias', 'animated', '-keyalg', 'RSA', '-keysize', '3072', '-validity', '12000', '-dname', 'CN=Animated Messages', '-storepass:file', tmp], quiet); rmSync(tmp);
}
mkdirSync(path.join(top, 'release'), { recursive: true });
const done = test ? path.join(out, 'test.apk') : path.join(top, 'release', `Animated-Messages-${version}.apk`);
run(exe(bt, 'zipalign'), ['-f', '-P', '16', '4', apk, done], quiet);
run(exe(jdk, 'java'), ['-jar', path.join(bt, 'lib/apksigner.jar'), 'sign', '--ks', key, '--ks-key-alias', 'animated', '--ks-pass', 'env:KPASS', '--v4-signing-enabled', 'false', done], { ...quiet, env: { ...process.env, KPASS: /password=(.*)/.exec(readFileSync(pass, 'utf8'))[1].trim() } });
console.log(done, (statSync(done).size / 1024).toFixed(0) + ' KB');
