import test from 'node:test'
import assert from 'node:assert/strict'
import {layout,pricing} from '../src/domain.ts'

test('multi-section venue fits its bounds with local seat coordinates',()=>{
  const plan=layout([{name:'Партер',rows:5,columns:8},{name:'Балкон',rows:2,columns:5}])
  const [a,b]=plan.sections
  assert.equal(a.seats.length,40)
  assert.equal(b.seats.length,10)
  assert.equal(b.y,a.height)
  assert.equal(b.y+b.height,plan.height)
  for(const section of plan.sections){
    assert.ok(section.x>=0 && section.x+section.width<=plan.width)
    assert.equal(new Set(section.seats.map(s=>s.rowNumber+'-'+s.seatNumber)).size,section.seats.length)
    for(const seat of section.seats){
      assert.ok(seat.x+seat.width<=section.width && seat.y+seat.height<=section.height)
    }
  }
})
test('reject invalid and oversized layouts before allocating seats',()=>{
  assert.throws(()=>layout([]))
  for(const rows of [0,1.5,NaN,51,100000000]) assert.throws(()=>layout([{name:'A',rows,columns:2}]))
  assert.throws(()=>layout([{name:'A',rows:40,columns:40}]))
})
test('event prices use physical seat IDs and section IDs',()=>{
  const sections=[{id:'a',seats:[{id:'1'},{id:'2'}]},{id:'b',seats:[{id:'3'}]}]
  assert.deepEqual(pricing(sections,{a:900,b:350.5}),[
    {id:'a',seats:[{seatId:'1',price:900},{seatId:'2',price:900}]},
    {id:'b',seats:[{seatId:'3',price:350.5}]}
  ])
  assert.throws(()=>pricing(sections,{a:2}))
  assert.throws(()=>pricing(sections,{a:2,b:-5}))
})
