import { advanceFilm,startFilm,sequences,enterNextCue } from './cinema'
import { byId } from './catalog'
import { formatValue } from './engine'

// [station, cue, meter, intervention, interpretation]. Numbers come only from the simulation.
export const tasks = [
 [31,1,2,'电压保持 32 V，局部遮阴加重','工作点的电压没动，电流因遮阴减小。功率是两者的乘积，别把当前工作功率当作曲线的最高功率。'],
 [5,1,0,'充电后将支路悬置','理想模型中没有放电通路。电流归零时，电容两端仍保有先前的电压。'],
 [37,1,2,'有人经过后不再触发，继续观察 4 秒','先看保持倒计时。只要尚未归零，灯具仍然耗电。归零时，功率才跳变。'],
 [10,1,3,'保持电源频率，增加轴上负载','频率固定，同步转速保持原值。转子转速降低，与同步转速的相对差增大。'],
 [13,2,4,'箱体停在光束中，改为每次扫描都按电平计数','箱数没有增加。同一次遮挡却被多次记录，显示计数不能再代表箱数。'],
 [14,1,3,'同一金属工件，间隙由 2 mm 增至 5 mm','间隙越过模型的释放边界，原来为 1 的输出切换为 0。别把释放边界与动作距离混淆。'],
 [26,2,0,'保持输入电压与占空比，只切换电感档位','查看旁边的峰峰电流。这个稳态模型里电感改变纹波，输出平均电压没有跟着变。'],
 [3,1,0,'保持原接线，改从第二芯发送测试信号','逐一比较两个回响端。第二芯在 X2.1 上响应，回响揭示了当前接线的交叉关系。'],
 [32,2,1,'保持遮阴，触发一次全曲线扫描','局部扰动此前在一个低峰附近。扫描让工作点接近更高峰，仍应将工作功率和理论峰值分开。'],
 [38,1,0,'风机继续运行，关闭冷源','阀请求仍然存在，但取热停止。此时房间有正的净得热，所以温度回升。']
] as const
export const directions=['降低','保持','升高']
export function capture(id:number) {
 const task=tasks.find(t=>t[0]===id)
 const lesson=byId(id)
 if(!task||!lesson) throw Error('该工位还没有预测实验')
 const [,step,meter,action,reason]=task
 const cues=sequences[id]
 let f=startFilm(lesson)
 for(let k=0;k<step-1;k++) f=advanceFilm(lesson,f,cues[k].seconds)
 const previous=cues[step-1],next=cues[step]
 const point=(offset:number)=>{
   const frame=f.run.state.frame
   const [label,value,unit]=frame.meters[meter]
   return {label,value,unit,shown:formatValue(value),offset,meters:frame.meters}
 }
 const samples=[point(-previous.seconds*previous.rate)]
 for(let k=1;k<=Math.round(previous.seconds*10);k++){
   f=advanceFilm(lesson,f,.1,k===Math.round(previous.seconds*10))
   samples.push(point((k/10-previous.seconds)*previous.rate))
 }
 const cut=samples.length-1
 f=enterNextCue(lesson,f)
 samples.push(point(0))
 for(let k=1;k<=Math.round(next.seconds*10);k++){
   f=advanceFilm(lesson,f,.1,k===Math.round(next.seconds*10))
   samples.push(point(k/10*next.rate))
 }
 const from=samples[cut],last=samples.at(-1)!
 const change=samples.findIndex((p,k)=>k>cut&&p.shown!==from.shown)
 const answer=last.shown===from.shown?1:last.value>from.value?2:0
 return {id,lesson,action,reason,samples,cut,from,last,answer,change}
}
