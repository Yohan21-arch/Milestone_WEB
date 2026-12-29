import {preview} from "vite"
import {launch} from "../../../tests/launch.mjs"
import assert from "node:assert/strict"
import {writeFileSync} from "node:fs"
const server=await preview({configFile:false,preview:{host:"127.0.0.1",port:5289,strictPort:true}})
const {browser,close}=await launch("chrome")
const report={version:browser.version(),errors:[],requests:[]}
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 page.on("pageerror",e=>report.errors.push(e.message))
 page.on("console",m=>{if(m.type()==="error"||/context lost/i.test(m.text()))report.errors.push(m.text().slice(0,200))})
 page.on("response",r=>{const path=new URL(r.url()).pathname;report.requests.push([path,r.status()])})
 await page.goto("http://127.0.0.1:5289/",{waitUntil:"domcontentloaded",timeout:90000})
 await page.waitForFunction(()=>!!document.querySelector(".resident-label")||document.body.innerText.includes("Could not load"),null,{timeout:75000})
 await page.waitForTimeout(1800)
 report.labels=await page.locator(".resident-label").count()
 console.log('Public labels',report.labels,report.errors)
 assert.equal(report.labels,39)
 const key=page.keyboard
 await key.press("m")
 const pos=()=>page.locator('.atlas i').getAttribute('style')
 const first=await pos()
 await key.down("w");await page.waitForTimeout(1450);await key.up("w")
 report.movement=[first,await pos()]
 assert.notEqual(...report.movement)
 await key.press("m");await key.press("Escape")
 const clock=page.locator('dialog time')
 report.before=await clock.innerText()
 await page.getByText("Fast-forward 2 hours").click()
 report.after=await clock.innerText()
 assert.equal(Number(report.after.slice(0,2)),Number(report.before.slice(0,2))+2)
 await page.getByRole("button",{name:"Restart scene"}).click()
 await page.waitForTimeout(700)
 assert.equal(await page.locator(".resident-label").count(),39)
 assert.ok(report.requests.every(([p,s])=>!p.includes('__local')&&!p.includes('estate/')&&s===200))
 assert.deepEqual(report.errors,[])
 report.pass=true
 console.log(report.movement,report.before,report.after)
}finally{
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(report,null,2))
 await close()
 await server.close()
}
