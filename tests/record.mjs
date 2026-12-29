import {writeFileSync} from "node:fs"
import {check} from "./production.mjs"

// Capture the real WebGL canvas. DOM overlays are outside this stream.
await check("record",async ({page,out,restart,result})=>{
 await restart("High")
 await page.waitForTimeout(1000)
 await page.evaluate(()=>{
  const stream=document.querySelector("canvas").captureStream(30)
  const recorder=new MediaRecorder(stream,{mimeType:"video/webm;codecs=vp8",videoBitsPerSecond:3800000})
  window.finishMovie=()=>new Promise(resolve=>{
   recorder.ondataavailable=({data})=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(",")[1])
    reader.readAsDataURL(data)
    for(const track of stream.getTracks())track.stop()
   }
   recorder.stop()
  })
  recorder.start()
 })
 const key=page.keyboard
 await page.waitForTimeout(850)
 await key.down("w")
 await page.waitForTimeout(1400)
 await key.down("ControlLeft")
 await page.waitForTimeout(1100)
 await key.press("Space")
 await page.waitForTimeout(1100)
 await key.up("ControlLeft")
 await key.press("ShiftLeft")
 await page.waitForTimeout(1000)
 await key.up("w")
 await page.waitForTimeout(450)
 for(let i=0;i<2;i++){
  await page.mouse.move(1000,350)
  await page.mouse.down({button:"middle"})
  await page.mouse.move(345,350,{steps:45})
  await page.mouse.up({button:"middle"})
 }
 await page.waitForTimeout(850)
 const movie=Buffer.from(await page.evaluate(()=>window.finishMovie()),"base64")
 result.bytes=movie.length
 writeFileSync(`${out}/motion.webm`,movie)
})
