import test from 'node:test'
import assert from 'node:assert/strict'
import {rotate,move,towardScreen,problem} from '../src/plan.ts'

function fixture(){
  const seat={x:90,y:90,width:20,height:20,rotation:0,rowNumber:1,seatNumber:1}
  const area={name:'A',x:200,y:200,width:200,height:200,rotation:0,seats:[seat]}
  return {seat,area,plan:{width:1200,height:800,sections:[area]}}
}
test('screen angle compensates section rotation',()=>{
  const {seat,area,plan}=fixture()
  assert.equal(towardScreen(plan,area,seat),45)
  area.rotation=90
  assert.equal(towardScreen(plan,area,seat),-45)
  seat.x=190-10
  assert.equal(towardScreen(plan,area,seat),-52)
  assert.ok(Math.abs(rotate(0,20,-90).x-20)<1e-8)
})
test('rotated seat stays inside section, duplicate numbers are rejected',()=>{
  const {seat,area,plan}=fixture()
  seat.rotation=45
  seat.x=0
  assert.ok(problem(plan))
  move(area,seat,-40,300)
  assert.equal(seat.x,5)
  assert.equal(seat.y,175)
  assert.equal(problem(plan),'')
  area.seats.push({...seat,x:50})
  assert.match(problem(plan),/повторяется/)
})
