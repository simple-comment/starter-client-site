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
import sharp from "sharp"
const source=process.env.GITHUB_WORKSPACE
const build=(options={})=>execFileSync(process.execPath,['build.mjs'],{cwd:source,env:{...process.env,...options}})
function client(config){
 build(config)
 fs.cpSync(source+'/dist','../client',{recursive:true})
}
async function shot(p,label){
 await p.evaluate(()=>document.fonts.ready)
 const pic=await p.screenshot({fullPage:true})
 fs.writeFileSync('../'+label+'.png',pic)
 const thumb=await sharp(pic).resize({width:label==='mobile'?375:1040,withoutEnlargement:true}).jpeg({quality:79}).toBuffer()
 for(const chunk of thumb.toString('base64').match(/.{1,1900}/g))console.log('proof',label,chunk)
}
async function design(){
 client({})
 const p=await fresh()
 for(const [label,width,height,path] of [['desktop',1366,920,'/'],['story',1220,860,'/blog/2026-07-04-first-tomatoes-of-summer/'],['mobile',390,844,'/']]) {
  await p.setViewportSize({width,height})
  await p.goto(publisher+path)
  await shot(p,label)
 }
 for(const width of [320,390,768,1024,1440]){
  await p.setViewportSize({width,height:800})
  for(const path of ['/','/examples/','/blog/','/blog/2026-12-15-winter-holiday-festival/','/festival/','/noticeboard/','/about/']){
    await p.goto(publisher+path)
    await p.evaluate(()=>document.fonts.ready)
    const actual=await p.evaluate(()=>document.documentElement.scrollWidth)
    if (actual>width) throw Error(path+' width '+actual+' at '+width)
    assert.equal(await p.locator('h1').count(),1)
    assert(await p.evaluate(()=>Array.from(document.images).every(i=>i.naturalWidth>0)))
  }
 }
 console.log('PASS page widths, images, primary headings')
 await p.close()
}
const festival='/blog/2026-12-15-winter-holiday-festival/'
const repair='/blog/2026-09-12-saturday-at-the-repair-cafe/'
const topics=database.collection('comments')
let current
const topicIds=async()=> (await topics.find({},{projection:{id:1}}).toArray()).map(x=>x.id)
async function prepare(){
 const p=current=await fresh()
 await p.goto(service+'/')
 await p.locator('input').first().fill('site-owner')
 await p.locator('input[type=password]').first().fill(process.env.SIMPLE_COMMENT_MODERATOR_PASSWORD)
 await p.getByRole('button',{name:'Sign in',exact:true}).click()
 await p.getByRole('link',{name:/Discussions/i}).first().click()
 await p.getByRole('button',{name:'Create discussion',exact:true}).first().click()
 const field=p.locator('#new-topic-title')
 await field.fill('Millbrook notices')
 await field.press('Enter')
 await p.getByText('Use on website',{exact:true}).first().click()
 const id=await p.getByLabel('Discussion identifier').first().inputValue()
 assert((await p.locator('details[open] code').first().textContent()).includes(JSON.stringify(id)))
 assert(await topics.findOne({id}))
 console.log('PASS Service Home title only -> Use on website',id)
 await p.context().close()
 return id
}
async function guest(){
 const p=current=await fresh()
 const network=[]
 p.on('response',r=>network.push([r.request().method(),r.url(),r.status()]))
 const visit=async(path,expected)=>{
  network.length=0
  await p.goto(path)
  await p.locator('#simple-comment textarea').first().waitFor()
  await p.waitForLoadState('networkidle')
  const gets=network.filter(([method,url,status])=>method==='GET' && url.includes('/functions/topic/') && status===200)
  assert(gets.length,'topic read '+path)
  const id=gets.at(-1)[1].split('/').pop()
  assert(gets.every(g=>g[1].endsWith('/'+id)))
  if(expected)assert.equal(id,expected)
  const paths=network.map(n=>n[1])
  for(const asset of ['/js/simple-comment.js','/css/simple-comment-style.css','/.netlify/functions/verify']){
    assert(network.some(n=>n[1]===service+asset && (asset.includes('verify') || n[2]===200)),'asset or verify '+asset)
  }
  assert(paths.filter(u=>u.includes('/.netlify/functions/')).every(u=>new URL(u).origin===service))
  assert(!await p.locator('.unavailable').isVisible())
  console.log('PASS assets and API',path,'->',id)
  return id
 }
 const has=async text=>p.getByText(text,{exact:true}).first().waitFor()
 const post=async(text,first=false)=>{
  const area=p.locator('#simple-comment textarea').first()
  await area.fill(text)
  if(first){
   const fields=p.locator('#simple-comment input:visible')
   await fields.nth(0).fill('Test Neighbor')
   await fields.nth(1).fill('fixture'+Date.now()+'@example.com')
  }
  await p.locator('#simple-comment button[type=submit]').last().click()
  await has(text)
  await p.reload()
  await has(text)
  await p.waitForLoadState('networkidle')
  const cookies=await p.context().cookies()
  console.log('session flags',cookies.map(c=>[c.httpOnly,c.secure,!!c.partitionKey]))
  assert(cookies.some(c=>c.httpOnly && c.secure && c.partitionKey),'expected partitioned HttpOnly cookie')
  assert.equal(await p.locator('#simple-comment input:visible').count(),0)
  console.log('PASS guest, reload and persisted partitioned session',text)
 }
 return {p,visit,has,post,network}
}
async function scenarios(id){
 const cfg={COMMENT_SERVICE:service,NOTICEBOARD_ID:id}
 client(cfg)
 let {p,visit,post,has}=await guest()
 const a=await visit(publisher+festival)
 await post('A1 test lantern',true)
 const b=await visit(publisher+repair)
 assert.notEqual(a,b)
 assert.equal(await p.getByText('A1 test lantern').count(),0)
 await post('A2 test repair')
 await visit(publisher+festival,a)
 await has('A1 test lantern')
 assert.equal(await p.getByText('A2 test repair').count(),0)
 assert(fs.readFileSync('../client/examples/index.html','utf8').includes(a))
 const md=source+'/content/blog/2026-12-15-winter-holiday-festival.md'
 const original=fs.readFileSync(md,'utf8')
 fs.writeFileSync(md,original.replace(/^#.*/, '# Changed headline'))
 const newArticle=source+'/content/blog/first-frost.md'
 fs.writeFileSync(newArticle,'# First frost\n\nTest from a new file.\n')
 client(cfg)
 fs.writeFileSync(md,original)
 fs.unlinkSync(newArticle)
 await visit(publisher+festival,a)
 await has('A1 test lantern')
 assert.equal(await p.locator('h1').textContent(),'Changed headline')
 console.log('PASS A independent discussions + headline change')
 const before=await topicIds()
 const freshGuest=await guest()
 const freshId=await freshGuest.visit(publisher+'/blog/first-frost/')
 assert(!before.includes(freshId))
 assert(await topics.findOne({id:freshId}))
 assert(freshGuest.network.some(([method,url,status])=>method==='POST' && url.endsWith('/functions/topic') && status===201))
 await freshGuest.post('B test frost',true)
 console.log('PASS B created from clean browser on first visit')
 current=p
 await visit(publisher+'/festival/','winter-festival')
 await post('C1 test program')
 await visit(publisher+'/festival/visit/','winter-festival')
 await has('C1 test program')
 await post('C2 test visit')
 await visit(publisher+'/festival/','winter-festival')
 await has('C2 test visit')
 console.log('PASS C both directions')
 assert(id,'must have prepared discussion')
 const count=await topics.countDocuments()
 await visit(publisher+'/noticeboard/',id)
 assert.equal(await topics.countDocuments(),count)
 await post('D prepared notice')
 await visit(publisher+'/noticeboard/',id)
 await has('D prepared notice')
 console.log('PASS D prepared topic, no second discussion')
 const same=await guest()
 await same.visit(service+'/village'+festival)
 await same.post('Same origin test',true)
 console.log('PASS same origin')
 await same.visit(service+'/village/festival/','winter-festival')
 await same.has('C1 test program')
 console.log('PASS same-origin shared selection')
}
try {
 await design()
 let id
 try { id=await prepare() } catch(e) {
   console.log('Owner step failed',e.message.slice(0,320))
   if (current && !current.isClosed()) await inspect(current)
 }
 await scenarios(id)
 await browser.close()
 process.exit(0)
} catch(e) {
 console.error('stage failure',e.message.slice(0,480),e.stack?.split('\n').filter(l=>l.includes('rehearsal.mjs')).slice(-4))
 if(current&&!current.isClosed()) await inspect(current)
 process.exit(1)
}
