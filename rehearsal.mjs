import https from 'node:https'
import fs from 'node:fs'
import { join, extname, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { chromium } from 'playwright-core'
import { MongoClient } from 'mongodb'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
const require = createRequire(import.meta.url)
const files = {'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.json':'application/json'}
const service = 'https://127.0.0.1:8443'
const publisher = 'https://localhost:7443'
const db = await MongoClient.connect(process.env.DB_CONNECTION_STRING)
const database = db.db(process.env.DATABASE_NAME)
const key = fs.readFileSync('../key'), cert = fs.readFileSync('../cert')
function serve(origin, folder) {
 const root = resolve(folder)
 return https.createServer({key,cert},async (req,res)=>{
  const url = new URL(req.url,origin), path = url.pathname
  try {
   if (origin===service && path.startsWith('/.netlify/functions/')) {
    const name=path.split('/')[3]
    if(!/^[a-z-]+$/.test(name)) throw Error('function name')
    let body=''
    for await (let chunk of req) body+=chunk
    const response=await require('./functions/'+name+'.cjs').handler({
     path, rawUrl:url.href, headers:req.headers, httpMethod:req.method, body,
     queryStringParameters:Object.fromEntries(url.searchParams),rawQuery:url.search.slice(1)
    })
    console.log('API',req.method,path.replace(/\/user\/.*/, '/user/profile'),response.statusCode)
    res.writeHead(response.statusCode,{...response.headers,...response.multiValueHeaders})
    res.end(response.body)
    return
   }
   const file=join(root,path,path.endsWith('/')?'index.html':'')
   if (!file.startsWith(root+'/') || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
     res.writeHead(404).end(); return
   }
   res.writeHead(200,{'Content-Type':files[extname(file)]||'application/octet-stream','Access-Control-Allow-Origin':'*','Cache-Control':'no-store'})
   res.end(fs.readFileSync(file))
  } catch(e) { console.error('fixture error',e.name,String(e.message).slice(0,120));res.writeHead(500).end() }
 }).listen(Number(new URL(origin).port),'127.0.0.1')
}
serve(service,'dist')
serve(publisher,'../client')
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--host-resolver-rules=MAP localhost 127.0.0.1']})
console.log('Chrome',browser.version())
const fresh=async()=>{
 const context=await browser.newContext({ignoreHTTPSErrors:true})
 const p=await context.newPage()
 p.setDefaultTimeout(7500)
 p.on('pageerror',e=>console.log('pageerror',e.message.slice(0,180)))
 p.on('response',r=>{if(r.status()>=400 && !r.url().includes('user/')) console.log('http',new URL(r.url()).pathname,r.status())})
 return p
}
async function inspect(p) {
 console.log('view',new URL(p.url()).pathname, (await p.locator('body').innerText()).slice(-900))
 console.log('controls',await p.locator('input,textarea,button,select').evaluateAll(ns=>ns.map(n=>[n.tagName,n.type,n.name,n.placeholder,n.innerText,n.getAttribute('aria-label')].filter(Boolean).join('|')).slice(0,24)))
}
fs.mkdirSync('../client',{recursive:true})
const { comments } = await import(process.env.GITHUB_WORKSPACE + '/comments.mjs')
const embed = comments('/blog/winter/', { service })
fs.writeFileSync('../client/index.html', '<!doctype html><title>Winter</title>'+embed.style+embed.section)
console.log('collections',(await database.listCollections().toArray()).map(x=>x.name))
for(const url of [service,publisher]){
 const p=await fresh()
 await p.goto(url)
 await p.waitForTimeout(1400)
 await inspect(p)
 if(url===publisher && await p.locator('textarea').count()){
  await p.locator('textarea').first().fill('Test visit')
  await p.waitForTimeout(500)
  await inspect(p)
 }
}
await browser.close()
process.exit(0)
