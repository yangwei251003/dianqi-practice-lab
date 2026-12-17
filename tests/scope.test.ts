import {test} from 'node:test'
import assert from 'node:assert/strict'
import {capture,tasks} from '../src/core/scope'

const expected:Record<number,number>={31:0,5:1,37:0,10:2,13:2,14:0,26:1,3:2,32:2,38:2}
for(const [id] of tasks)test('工位 '+id+' 的模型采样可复现',()=>{
 const t=capture(id)
 assert.equal(t.answer,expected[id])
 assert.deepEqual(t.samples,capture(id).samples)
 assert.equal(t.from.offset,0)
 assert.equal(t.samples[t.cut+1].offset,0)
 assert.ok(t.samples.every((p,k)=>Number.isFinite(p.value)&&(!k||p.offset>=t.samples[k-1].offset)))
 if(t.answer===1)assert.equal(t.change,-1)
 else assert.ok(t.change>t.cut)
 if(id===37)assert.equal(t.samples[t.change].offset,3)
 if(id===31)assert.deepEqual([t.from.shown,t.last.shown],['295.97','75.48'])
})
test('不为未开放工位生成预测',()=>assert.throws(()=>capture(999)))
