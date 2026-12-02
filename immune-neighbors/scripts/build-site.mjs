import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire('/opt/npm-tools/node_modules/')
const esbuild = require('esbuild')
const tw = require('tailwindcss')
const root = '/home/claude/sp-game'
fs.rmSync('/tmp/site', { recursive: true, force: true }); fs.mkdirSync('/tmp/site/data', { recursive: true })

const out = await esbuild.build({
  entryPoints: [path.join(root, 'src/main.tsx')], bundle: true, write: false, minify: true, format: 'esm', jsx: 'automatic',
  charset: 'utf8', nodePaths: ['/opt/npm-tools/node_modules'], loader: { '.json': 'json' }, target: 'es2022',
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [{ name: 'css-stub', setup(b) { b.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'js' })) } }],
})
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')

const files = []
const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p) : /\.(tsx|ts)$/.test(f.name) && files.push(p) } }
walk(path.join(root, 'src'))
const cand = new Set()
for (const f of files) for (const t of fs.readFileSync(f, 'utf8').split(/[\s"'`<>{}()=;,]+/)) if (t) cand.add(t)
const compiler = await tw.compile(fs.readFileSync(path.join(root, 'src/index.css'), 'utf8'), {
  base: '/opt/npm-tools/node_modules/tailwindcss',
  loadStylesheet: async (id, base) => { const p = id === 'tailwindcss' ? '/opt/npm-tools/node_modules/tailwindcss/index.css' : path.resolve(base, id); return { path: p, base: path.dirname(p), content: fs.readFileSync(p, 'utf8') } },
})
const css = compiler.build([...cand])

fs.writeFileSync('/tmp/site/index.html', `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Breaching the Tumor Ecotype: Level 1</title>
<style>${css}</style>
</head>
<body>
<div id="root"></div>
<script type="module">${js}</script>
</body>
</html>
`)
fs.copyFileSync(path.join(root, 'public/data/wu-2021-immune-neighbors.json'), '/tmp/site/data/wu-2021-immune-neighbors.json')
for (const f of ['index.html', 'data/wu-2021-immune-neighbors.json']) console.log(f, (fs.statSync('/tmp/site/' + f).size / 1024).toFixed(0) + ' KB')
