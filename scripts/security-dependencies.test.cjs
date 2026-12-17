const assert = require('node:assert/strict');
const { test } = require('node:test');
const { spawnSync } = require('node:child_process');
const { createRequire } = require('node:module');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

test('shell-quote rejects operator objects containing injected newlines', () => {
  const shell = require('shell-quote');
  assert.throws(() => shell.quote([{ op: ';\nprintf injected' }]), TypeError);
  for (const separator of ['\n', '\r', '\u2028', '\u2029']) {
    assert.throws(() => shell.quote([{ comment: 'note' }, 'ok', separator + 'next']), TypeError);
  }
  const args = ['line1\nline2', '$(printf injected)', 'semi;colon', 'trailing\\'];
  const child = spawnSync('/bin/sh', ['-c', `printf '%s\\0' ${shell.quote(args)}`], { encoding: 'utf8' });
  assert.equal(child.status, 0, child.stderr);
  assert.deepEqual(child.stdout.split('\0').slice(0, -1), args);
});

test('cross-spawn Windows escaping rejects command separators and neutralizes percent expansion', () => {
  // Exercise the Windows escaping path even when the test host is macOS.
  const escape = require('cross-spawn/lib/util/escape');
  for (const value of ['safe\rcommand', 'safe\ncommand']) {
    assert.throws(() => escape.command(value), TypeError);
    assert.throws(() => escape.argument(value), TypeError);
  }
  assert.match(escape.argument('%USERPROFILE%'), /%%cd:~,%/);
  assert.equal(typeof escape.argument('a b&c'), 'string');
});

test('proxy-addr restricts IPv4-mapped IPv6 addresses to the configured subnet', () => {
  const trust = require('proxy-addr').compile('127.0.0.0/8');
  assert.equal(trust('127.0.0.1'), true);
  assert.equal(trust('::ffff:127.0.0.1'), true);
  assert.equal(trust('::ffff:10.0.0.1'), false);
  assert.equal(trust('::ffff:192.168.1.1'), false);
});

test('serialize-javascript retains the Webpack cache API and escapes HTML delimiters', () => {
  const serialize = require('serialize-javascript');
  const value = { text: '</script><script>alert(1)</script>', pattern: /hello/gi, count: 42 };
  const output = serialize(value);
  assert.doesNotMatch(output, /<\/script>/i);
  const restored = new Function(`return (${output})`)();
  assert.equal(restored.text, value.text);
  assert.equal(restored.pattern.source, 'hello');
  assert.equal(restored.count, 42);
});

for (const parent of ['renderkid', 'cheerio-select', 'svgo']) {
  test(`css-what remains compatible with the css-select used by ${parent}`, () => {
    const fromParent = createRequire(require.resolve(parent));
    const select = fromParent('css-select');
    const document = require('htmlparser2').parseDocument('<main><a class="safe" href="https://example.com">ok</a><p>text</p></main>');
    assert.equal(select.selectAll('main > a.safe[href^="https:"]', document.children).length, 1);
    assert.equal(select.selectAll('main > :not(a)', document.children).length, 1);
  });
}

test('Webpack compiles and renders HTML with the updated build dependencies', { timeout: 30000 }, async () => {
  const webpack = require('webpack');
  const HtmlWebpackPlugin = require('html-webpack-plugin');
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'note-webpack-security-'));
  const entry = path.join(directory, 'entry.ts');
  await fs.writeFile(entry, 'const message: string = "security"; globalThis.securitySmoke = message?.length;');
  const compiler = webpack({
    mode: 'production',
    entry,
    output: { path: path.join(directory, 'dist'), filename: 'bundle.js' },
    module: { rules: [{ test: /\.ts$/, loader: require.resolve('esbuild-loader'), options: { loader: 'ts', target: 'es2015' } }] },
    plugins: [new HtmlWebpackPlugin({ templateContent: '<!doctype html><title>security check</title><h1>ok</h1>' })],
  });
  try {
    await new Promise((resolve, reject) => compiler.run((error, stats) => {
      if (error) return reject(error);
      if (stats.hasErrors()) return reject(new Error(stats.toString({ all: false, errors: true })));
      resolve();
    }));
    assert.match(await fs.readFile(path.join(directory, 'dist/index.html'), 'utf8'), /bundle\.js/);
  } finally {
    await new Promise((resolve, reject) => compiler.close(error => error ? reject(error) : resolve()));
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('Valine ships its storage client without external SDK imports', async () => {
  const entry = require.resolve('valine');
  const { metafile } = await require('esbuild').build({
    entryPoints: [entry], bundle: true, platform: 'browser', write: false, metafile: true,
  });
  assert.deepEqual(Object.keys(metafile.inputs), [path.relative(process.cwd(), entry)]);
  const { packages } = require('../package-lock.json');
  assert.equal(Object.keys(packages).some(key => /node_modules\/(leancloud-realtime|protobufjs)$/.test(key)), false);
});
