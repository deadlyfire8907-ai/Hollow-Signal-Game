const fs = require('node:fs'),
  http = require('node:http'),
  path = require('node:path');
const root = path.resolve(__dirname, '..', process.argv[2] || '.');
const port = Number(process.env.PORT || 4173);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
  '.png': 'image/png',
};
http
  .createServer((req, res) => {
    let name = new URL(req.url, 'http://localhost').pathname.replace(/^\/hollow-signal\//, '/');
    if (name.endsWith('/')) name += 'index.html';
    const target = path.resolve(root, '.' + name);
    if (!target.startsWith(root + path.sep) || !mime[path.extname(target)]) return res.writeHead(404).end();
    fs.readFile(target, (err, data) => {
      if (err) return res.writeHead(404).end();
      res.setHeader('Content-Type', mime[path.extname(target)]);
      res.end(data);
    });
  })
  .listen(port, '127.0.0.1', () =>
    console.log('Hollow Signal on http://127.0.0.1:' + port + '/hollow-signal/'),
  );
