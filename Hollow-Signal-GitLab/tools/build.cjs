// Offline and Pages builds use identical bytes, with no external scripts or fonts.
const fs = require('node:fs'),
  path = require('node:path');
process.chdir(path.resolve(__dirname, '..'));
const read = (file) => fs.readFileSync(file, 'utf8');
const mime = { '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf' };
function url(file) {
  const type = mime[path.extname(file)];
  if (!type) throw Error('Missing MIME type for ' + file);
  return 'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64');
}
function replaceAssets(text) {
  return text.replace(/assets\/[\w.-]+\.(webp|png|ttf)/g, (file) => url(file));
}
const license = ['barlowcondensed', 'ibmplexmono'].map((n) => read('assets/' + n + '-OFL.txt')).join('\n');
const html = replaceAssets(read('shell.html'))
  .replace(
    /<link rel="stylesheet" href="style.css"\s*\/?>/,
    () => '<style>' + replaceAssets(read('style.css')) + '</style>',
  )
  .replace(
    /<script src="(src\/[\w.-]+\.js)"><\/script>/g,
    (_, file) => '<script>\n' + read(file).replace(/<\/script/gi, '<\\/script') + '\n</script>',
  )
  .replace(
    '</body>',
    () =>
      '<div hidden aria-hidden="true">' +
      license.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</div>\n</body>',
  );
if (
  !html.includes('new Application()') ||
  html.includes('src="src/') ||
  html.includes('href="style.css"') ||
  html.includes('assets/')
)
  throw Error('Unresolved static dependency');
fs.mkdirSync('public', { recursive: true });
fs.writeFileSync('public/index.html', html);
fs.writeFileSync('index.html', html);
console.log('Standalone build ready', Buffer.byteLength(html), 'bytes');
