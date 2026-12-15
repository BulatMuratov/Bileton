import type {Box} from './domain'

export type Chair = Box & {rowNumber:number; seatNumber:number}
export type Area = Box & {name:string; seats:Chair[]}
export type Size = Pick<Box,'width'|'height'>
export type Plan = Size & {sections:Area[]}

export function rotate(x:number,y:number,degrees:number) {
  const a=degrees*Math.PI/180
  return {x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)}
}

export function towardScreen(plan:Plan,area:Area,seat:Chair) {
  const offset=rotate(seat.x+seat.width/2-area.width/2,
    seat.y+seat.height/2-area.height/2,area.rotation)
  const dx=plan.width/2-(area.x+area.width/2+offset.x)
  const dy=area.y+area.height/2+offset.y
  return Math.round(Math.atan2(dx,dy)*180/Math.PI-area.rotation)
}

function limits(parent:Size,b:Box) {
  const a=b.rotation*Math.PI/180
  const c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a))
  const x=Math.ceil((b.width*c+b.height*s-b.width)/2-1e-8)
  const y=Math.ceil((b.height*c+b.width*s-b.height)/2-1e-8)
  return {x,y,right:parent.width-b.width-x,bottom:parent.height-b.height-y}
}

export function move(parent:Size,b:Box,x:number,y:number) {
  const l=limits(parent,b)
  b.x=Math.max(l.x,Math.min(l.right,Math.round(x)))
  b.y=Math.max(l.y,Math.min(l.bottom,Math.round(y)))
}

function fits(parent:Size,b:Box) {
  const l=limits(parent,b)
  return [b.x,b.y,b.width,b.height,b.rotation].every(Number.isInteger) &&
    b.width>0 && b.height>0 && b.x>=l.x && b.y>=l.y && b.x<=l.right && b.y<=l.bottom
}

export function problem(plan:Plan) {
  if(![plan.width,plan.height].every(n=>Number.isInteger(n)&&n>0)) return 'Задайте размеры площадки.'
  if(!plan.sections.length) return 'Добавьте секцию.'
  for(const area of plan.sections) {
    if(!area.name.trim()) return 'Укажите название секции.'
    if(!fits(plan,area)) return area.name+' — секция выходит за границы площадки. Проверьте размеры и угол.'
    if(!area.seats.length) return area.name+' — добавьте места.'
    const numbers=new Set<string>()
    for(const seat of area.seats) {
      const key=seat.rowNumber+' / '+seat.seatNumber
      if(!fits(area,seat)) return area.name+' — ряд / место '+key+' выходит за границы секции.'
      if(![seat.rowNumber,seat.seatNumber].every(n=>Number.isInteger(n)&&n>0)) return 'Проверьте номера рядов и мест.'
      if(numbers.has(key)) return area.name+' — повторяется ряд / место '+key+'.'
      numbers.add(key)
    }
  }
  return ''
}
