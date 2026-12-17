import {useState,useEffect,useMemo} from 'react'
import {ArrowRight,Download,Pause,Play,RotateCcw,StepBack,StepForward} from 'lucide-react'
import {capture,directions,tasks} from '../core/scope'
import {byId,num} from '../core/catalog'
import {formatValue} from '../core/engine'
import {CourseArt} from '../visual/art'
import './scope.css'

type Trace=ReturnType<typeof capture>
function download(t:Trace,choice:number){
 const rows=[['工位','操作','预测','仿真方向','阶段','相对时间(s)',...t.from.meters.map(([name,,unit])=>name+(unit?' / '+unit:''))],
 ...t.samples.map((p,i)=>[t.lesson.title,t.action,directions[choice],directions[t.answer],i<=t.cut?'变更前':'变更后',+p.offset.toFixed(6),...p.meters.map(m=>m[1])])]
 const csv=rows.map(line=>line.map(cell=>'"'+String(cell).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}))
 a.download='教学仿真-'+num(t.id)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}

function Screen({t,cursor,open}:{t:Trace;cursor:number;open:boolean}){
 const {samples,from,cut,last}=t
 const visible=open?samples:samples.slice(0,cut+1)
 const values=visible.map(p=>p.value)
 const low=Math.min(...values),high=Math.max(...values)
 const pad=(high-low||Math.abs(high)||1)*.18
 const x=(time:number)=>84+600*(time-samples[0].offset)/(last.offset-samples[0].offset)
 const y=(v:number)=>40+195*(high+pad-v)/(high-low+pad*2)
 const cur=samples[cursor],zero=x(0)
 const trace=(start:number,end:number)=>samples.slice(start,end+1).flatMap((p,k,list)=>{
   const at=(value:number)=>x(p.offset)+','+y(value)
   return k&&[3,13,14,37].includes(t.id)?[at(list[k-1].value),at(p.value)]:[at(p.value)]
 }).join(' ')
 return <div className="wave-screen">
  <div><span>{from.label} · {cursor<=cut?'变更前':'变更后'}</span><strong>{cur.shown} <small>{cur.unit}</small></strong></div>
  <svg viewBox="0 0 720 282" role="img" aria-label={open?'模型读数随时间的变化，可使用下方滑块逐点读取':'只显示操作前的模型读数，右侧待预测'}>
   <defs><pattern id="scopegrid" width="25" height="19.5" patternUnits="userSpaceOnUse" x="84" y="40"><path d="M25 0H0V19.5" fill="none" stroke="#446963" strokeWidth="1"/></pattern></defs>
   <rect x="84" y="40" width="600" height="195" fill="url(#scopegrid)" stroke="#597b72"/>
   {!open&&<rect x={zero} y="40" width={684-zero} height="195" fill="#112826" opacity=".72"/>}
   {[high,(low+high)/2,low].map((v,i)=>high===low&&i!==1?null:<text x="75" y={y(v)+5} key={i} textAnchor="end">{Number(v.toPrecision(4))}</text>)}
   <path d={'M'+zero+' 36V235'} stroke="#fbd391" strokeDasharray="6 4"/>
   <text x={zero} y="24" textAnchor="middle">工况切换</text>
   <text x="84" y="265">{+samples[0].offset.toFixed(2)} s</text><text x={zero} y="265" textAnchor="middle">0</text><text x="684" y="265" textAnchor="end">+{last.offset.toFixed(1)} s</text>
   <polyline points={trace(0,cut)} fill="none" stroke="#89edcd" strokeWidth="4"/>
   {open?<><polyline points={trace(cut,samples.length-1)} fill="none" stroke="#ffbf68" strokeWidth="4"/>
    {t.change>=0&&<circle cx={x(samples[t.change].offset)} cy={y(samples[t.change].value)} r={10} fill="none" stroke="#ffcf81" strokeWidth="2"/>}</>:<text x={(zero+684)/2} y="140" textAnchor="middle">预测后揭晓</text>}
   <path d={'M'+x(cur.offset)+' 40V235'} stroke="white" strokeDasharray="2 5"/>
   <circle cx={x(cur.offset)} cy={y(cur.value)} r="6" fill="#fff" stroke="#095349" strokeWidth="2"/>
  </svg>
 </div>
}

export default function Scope({id}:{id:number}){
 const ix=tasks.findIndex(t=>t[0]===id)
 const t=useMemo(()=>capture(ix<0?31:id),[id,ix])
 const [choice,choose]=useState<number|null>(null)
 const [cursor,seek]=useState(t.cut)
 const [playing,play]=useState(false)
 const end=t.samples.length-1,cur=t.samples[cursor]
 const jump=(k:number)=>{play(false);seek(k)}
 useEffect(()=>{
  if(!playing)return
  if(cursor>=end){play(false);return}
  const tick=setTimeout(()=>seek(k=>Math.min(k+1,end)),100)
  return ()=>clearTimeout(tick)
 },[playing,cursor,end])
 const visit=(i:number)=>'#/predict/'+tasks[i][0]
 if(ix<0)return <p>此工位还没有预测实验。<a className="btn primary" href={visit(0)}>打开光伏实验</a></p>
 return <section className="pred">
  <div className="pred-top"><span>读数预测　/　{num(ix+1)} · 10</span>
  <select aria-label="切换预测实验" value={ix} onChange={e=>location.hash=visit(+e.target.value)}>
   {tasks.map(([n],i)=><option value={i} key={n}>{num(n)}　{byId(n)?.title}</option>)}</select></div>
  <div className="pred-body">
   <article className="pred-brief">
    <div className="pred-art"><CourseArt id={id}/></div>
    <small>虚拟工位 {num(id)}　·　教学仿真</small>
    <h1>{t.action}</h1>
    <p>经过 {t.last.offset.toFixed(1)} 秒模型时间，<b>{t.from.label}</b> 相比切换前的 {t.from.shown} {t.from.unit} 会怎样？</p>
    {choice===null?<div className="pred-choices">{directions.map((n,i)=><button key={n} onClick={()=>{choose(i);jump(t.change<0?end:t.change)}}>{['↘','→','↗'][i]} {n}</button>)}</div>:
    <div role="status" className="pred-result"><b>{choice===t.answer?'判断正确':'再看一次'} · 预测{directions[choice]}，结果{directions[t.answer]}</b><p>{t.reason}</p>
     <button onClick={()=>{choose(null);jump(t.cut)}}><RotateCcw size={15}/>重新预测</button>
     <a href={visit((ix+1)%tasks.length)}>下一题 <ArrowRight size={15}/></a></div>}
   </article>
   <section className="pred-panel">
    <Screen t={t} cursor={cursor} open={choice!==null}/>
    {choice!==null&&<div className="pred-controls">
     <div><b>切换前 {t.from.shown} → 终点 {t.last.shown} {t.last.unit}</b><span>切换{cursor<=t.cut?'前':'后'} {Math.abs(cur.offset).toFixed(2)} s</span></div>
     <input aria-label="回看仿真采样" type="range" min={0} max={end} value={cursor} aria-valuetext={cur.shown+cur.unit+'，相对时间 '+cur.offset.toFixed(2)+' 秒'} onChange={e=>jump(+e.target.value)}/>
     <div><button aria-label="上个采样" disabled={!cursor} onClick={()=>jump(cursor-1)}><StepBack size={16}/></button>
      <button onClick={()=>{if(cursor===end)seek(0);play(!playing)}}>{playing?<Pause size={15}/>:<Play size={15}/>}{playing?'暂停':cursor===end?'重播':'播放'}</button>
      <button aria-label="下个采样" disabled={cursor===end} onClick={()=>jump(cursor+1)}><StepForward size={16}/></button>
      <button onClick={()=>jump(t.change<0?end:t.change)}>{t.change<0?'全程保持 · 看终点':'首次变化 +'+Number(t.samples[t.change].offset.toFixed(3))+' s'}</button>
     </div></div>}
    <div className="pred-meters">{cur.meters.map(([n,v,u],i)=><div key={i}><small>{n}</small><b>{formatValue(v)} {u}</b></div>)}</div>
   </section>
  </div>
  <div className="pred-foot"><a href={'#/lab/'+id}>回到工位，亲手调参 <ArrowRight size={16}/></a>{choice!==null&&<button onClick={()=>download(t,choice)}><Download size={16}/>下载仿真采样 CSV</button>}</div>
  <p>模型时间以切换为零点。绿色段为切换前，橙色段为切换后。每步对应一个采样，首次变化按显示精度判断。预测实验独立运行，不会修改工位进度。</p>
 </section>
}
