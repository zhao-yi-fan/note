const assert = require('node:assert/strict');
const { test } = require('node:test');
const { EventEmitter } = require('node:events');
const { createRequire } = require('node:module');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

// An isolated installation can be supplied without installing every old example.
const load = process.env.NOTE_SECURITY_NODE_MODULES
  ? createRequire(path.resolve(process.env.NOTE_SECURITY_NODE_MODULES, '../package.json'))
  : require;

function isolated(source) {
  const child = spawnSync(process.execPath, ['-e', source], {
    encoding: 'utf8',
    timeout: 3000,
  });
  assert.ifError(child.error);
  assert.equal(child.status, 0, child.stderr);
}

test('HTML custom fragments preserve whitespace without quadratic backtracking', () => {
  isolated(`
    const assert = require('node:assert/strict');
    const { minify } = require(${JSON.stringify(load.resolve('html-minifier'))});
    const input = '<p><?php a' + ' '.repeat(256000) + 'a ?></p>';
    assert.equal(minify(input), input);
    assert.equal(minify('<p>  Hello  </p>', {collapseWhitespace: true}), '<p>Hello</p>');
  `);
});

test('image parsers reject zero-size ICNS, HEIF and JXL boxes without hanging', () => {
  isolated(`
    const assert = require('node:assert/strict');
    const size = require(${JSON.stringify(load.resolve('image-size'))});
    const { JXL } = require(${JSON.stringify(load.resolve('image-size/dist/types/jxl'))});
    const { HEIF } = require(${JSON.stringify(load.resolve('image-size/dist/types/heif'))});
    const icns = Buffer.alloc(16);
    icns.write('icns'); icns.writeUInt32BE(16, 4); icns.write('ic07', 8);
    assert.throws(() => size(icns));
    const box = Buffer.alloc(16);
    box.write('jxlp', 4);
    assert.throws(() => JXL.calculate(box));
    box.write('meta', 4);
    assert.throws(() => HEIF.calculate(box));
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB', 'base64');
    assert.equal(size(png).width, 1);
    assert.equal(size(png).height, 1);
  `);
});

test('SVGO removes executable scripts, handlers and URLs when the plugin is enabled', async () => {
  const SVGO = load('svgo');
  const optimizer = new SVGO({ full: true, plugins: [{ removeScriptElement: true }] });
  const result = await optimizer.optimize(`<svg xmlns="http://www.w3.org/2000/svg"
    xmlns:s="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
    <script>alert(1)</script><s:script>alert(2)</s:script>
    <a onclick="alert(3)" href="java&#9;script:alert(4)"><text>keep</text></a>
    <s:a xlink:href="javascript:alert(5)"><text>keep2</text></s:a>
    <foreignObject><iframe xmlns="http://www.w3.org/1999/xhtml"
      src="data:text/html,bad" srcdoc="bad" onload="bad"/></foreignObject>
    <a href="https://example.com"><text>safe link</text></a>
  </svg>`);
  assert.doesNotMatch(result.data, /script:|<script|<s:script|onclick|onload|srcdoc|data:text\/html/i);
  assert.match(result.data, /keep/);
  assert.match(result.data, /https:\/\/example.com/);
  const custom = await optimizer.optimize('<svg xmlns:c="urn:custom"><c:a href="javascript:custom"/></svg>');
  assert.match(custom.data, /javascript:custom/);
});

for (const name of ['http-proxy-middleware-legacy', 'http-proxy-middleware-v1']) {
  test(`${name} guards and releases unmatched upgrade sockets`, async () => {
    const exported = load(name);
    const createProxy = exported.createProxyMiddleware || exported;
    const middleware = createProxy('/proxy', { target: 'http://127.0.0.1:1', ws: true, logLevel: 'silent' });
    const socket = new EventEmitter();
    socket.destroy = () => socket.emit('close');
    middleware.upgrade({ url: '/unmatched', headers: {} }, socket, Buffer.alloc(0));
    // Even the legacy debounced handler must guard before returning.
    assert.equal(socket.listenerCount('error'), 1);
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(socket.listenerCount('error'), 1);
    assert.doesNotThrow(() => socket.emit('error', new Error('ECONNRESET')));
    assert.equal(socket.listenerCount('error'), 0);
    assert.equal(socket.listenerCount('close'), 0);
  });
}

test('Babel 6 preset-env accepts the patched Browserslist 4 query API', () => {
  const babel = load('babel-core');
  const result = babel.transform('const square = value => value ** 2;', {
    babelrc: false,
    presets: [[load.resolve('babel-preset-env'), { targets: { browsers: ['ie 11'] } }]],
  });
  assert.doesNotMatch(result.code, /=>|\*\*/);
});

test('legacy proxy guards every socket in a burst before debounce runs', () => {
  const createProxy = load('http-proxy-middleware-legacy');
  const middleware = createProxy('/proxy', { target: 'http://127.0.0.1:1', ws: true, logLevel: 'silent' });
  for (let index = 0; index < 20; index++) {
    const socket = new EventEmitter();
    socket.destroy = () => socket.emit('close');
    middleware.upgrade({ url: '/unmatched', headers: {} }, socket, Buffer.alloc(0));
    assert.doesNotThrow(() => socket.emit('error', new Error('ECONNRESET')));
    assert.equal(socket.listenerCount('error'), 0);
  }
});

test('legacy selfsigned certificate generation works with node-forge 1.4.1', () => {
  const certificate = load('selfsigned').generate([{ name: 'commonName', value: 'localhost' }], { days: 1 });
  assert.match(certificate.cert, /BEGIN CERTIFICATE/);
});

test('Mongoose 9 retains the chat example model and query APIs', () => {
  const mongoose = load('mongoose');
  const Message = mongoose.model('SecuritySmokeMessage', new mongoose.Schema({ username: String, content: String }));
  const message = new Message({ username: 'test', content: 'hello' });
  assert.equal(message.validateSync(), undefined);
  const query = Message.find().sort({ createAt: -1 }).limit(10);
  assert.equal(query.getOptions().limit, 10);
  mongoose.deleteModel('SecuritySmokeMessage');
});

test('Koa preserves middleware responses after the security update', async () => {
  const Koa = load('koa');
  const app = new Koa();
  app.use(ctx => { ctx.body = { ok: true }; });
  const server = await new Promise(resolve => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test('the old bundle analyzer can render its actual report template using EJS 3', async () => {
  const fs = require('node:fs/promises');
  const analyzerRoot = path.dirname(load.resolve('webpack-bundle-analyzer/package.json'));
  const template = await fs.readFile(path.join(analyzerRoot, 'views/viewer.ejs'), 'utf8');
  const output = load('ejs').render(template, {
    title: 'security smoke', mode: 'static',
    chartData: '[]', defaultSizes: 'parsed',
    enableWebSocket: false,
    escapeJson: value => JSON.stringify(value).replace(/</g, '\\u003c'),
    assetContent: () => '/* static viewer asset */',
  }, { filename: path.join(analyzerRoot, 'views/viewer.ejs') });
  assert.match(output, /security smoke/);
});

test('the legacy HTML image loader retains its loader-utils API', () => {
  const loader = load('html-withimg-loader');
  const output = loader.call({ query: '', cacheable() {} }, '<img src="./image.png">');
  assert.match(output, /require\(['"]\.\/image\.png['"]\)/);
  const utils = load('loader-utils');
  assert.equal(utils.parseQuery('?name=value').name, 'value');
  assert.deepEqual(utils.parseQuery(''), {});
  assert.equal(utils.interpolateName({ resourcePath: '/tmp/image.png' }, '[name].[ext]', {}), 'image.png');
});

test('Babel 6 evaluates own Math methods but skips inherited methods', () => {
  const results = [];
  load('babel-core').transform("Math.min(2, 3); Math.hasOwnProperty('min');", {
    babelrc: false,
    plugins: [() => ({ visitor: {
      CallExpression(path) { results.push(path.evaluate()); },
    } })],
  });
  assert.equal(results[0].confident, true);
  assert.equal(results[0].value, 2);
  assert.equal(results[1].confident, false);
});

test('Mongoose sanitizes projections and rejects internal filter operators', async () => {
  const mongoose = new (load('mongoose').Mongoose)();
  const Profile = mongoose.model('Profile', new mongoose.Schema({
    name: String,
    secret: { type: String, select: false },
  }));
  // Inspect the projection sent to the driver without needing a running database.
  const projections = [];
  Profile.collection.findOne = async (_filter, options) => {
    projections.push(options.projection);
    return null;
  };
  await Profile.findOne().sanitizeProjection(true).select({ secret: 1 });
  await Profile.findOne().sanitizeProjection(true).select({ name: { $toString: '$secret' } });
  assert.deepEqual(projections, [{ secret: 0 }, { name: 1 }]);
  assert.throws(() => mongoose.sanitizeFilter({ $_internalSchemaXor: [] }), /not allowed/);
});
