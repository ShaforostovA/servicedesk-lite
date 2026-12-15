import { scanSla } from '../lib/escalation'
export default defineNitroPlugin(nitroApp=>{
 if(process.env.SD_DISABLE_SLA_MONITOR==='true')return
 let running=false
 const timer=setInterval(async()=>{if(running)return;running=true;try{await scanSla()}catch{/* DB may not yet be ready during local startup. */}finally{running=false}},60_000)
 timer.unref()
 nitroApp.hooks.hook('close',()=>clearInterval(timer))
})
