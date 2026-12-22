import fs from 'node:fs'
const file=n=>new URL(n+'.json',import.meta.url)
const round=x=>+x.toFixed(3)
function metrics(rows){
 const stats={},raw=[],samples=[]
 for(const {stats:s,raw:r,samples:m} of rows){
  raw.push(...r);samples.push(...m)
  for(const [key,{sum,n,max}] of Object.entries(s)){
   const a=stats[key]??={sum:0,n:0,max:0}
   a.sum+=sum;a.n+=n;a.max=Math.max(max,a.max)
  }
 }
 const count=raw.length,ms=raw.map(r=>r[0]).sort((a,b)=>a-b),secs=ms.reduce((a,b)=>a+b)/1000
 const p=n=>ms[Math.ceil(count*n/100)-1]
 const mean=k=>round(raw.reduce((s,v)=>s+v[k],0)/count)
 return {seconds:round(secs),count,fps:round(count/secs),median:p(50),p95:p(95),p99:p(99),max:p(100),long:[33.3,50,100].map(t=>ms.filter(v=>v>t).length),draws:mean(1),peakDraws:Math.max(...raw.map(r=>r[1])),triangles:mean(2),peakHeap:Math.max(...samples.map(s=>s[2])),end:samples.at(-1).slice(2,6),cpu:Object.fromEntries(Object.entries(stats).map(([k,s])=>[k,[round(s.sum/count),round(s.max),s.n]]))}
}
for(const name of process.argv.slice(2)){
 const data=JSON.parse(fs.readFileSync(file(name)))
 const out=data.rounds.map(r=>({all:metrics(r.sections),regions:Object.fromEntries(r.sections.map(s=>[s.name,metrics([s])]))}))
 const combined=metrics(data.rounds.flatMap(r=>r.sections))
 fs.writeFileSync(file(name+'-summary'),JSON.stringify({combined,rounds:out}))
 console.log(name,data.before,data.after,data.meta,'first',data.startup.first,'gpu',data.gpu.length,'long',data.long.length,'errors',data.errors)
 console.log(combined)
 for(const [i,r] of out.entries()){
  const {cpu,...v}=r.all
  console.log(i,v, data.rounds[i].mounted,data.rounds[i].free,data.rounds[i].skip,data.rounds[i].wolves,data.rounds[i].bites)
  if(i<2)for(const [k,v] of Object.entries(r.regions))console.log(k,v.fps,v.max,...['loop','render','horse','people','scenery','tiles','fight'].map(key=>v.cpu[key]?.[0]))
 }
 console.log('events',data.events.filter(e=>!e[1].includes('transfer')).sort((a,b)=>b[3]-a[3]).slice(0,12))
}
