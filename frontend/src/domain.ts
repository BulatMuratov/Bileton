export interface Box {
  x: number
  y: number
  width: number
  height: number
  rotation: number
}
export interface Seat extends Box {
  id: string
  rowNumber: number
  seatNumber: number
  price: number
  status: string
}
export interface Section extends Box { id: string; name: string; seats: Seat[] }
export interface Venue {
  id: string
  name: string
  description: string
  width: number
  height: number
  sections: Section[]
}
export interface Show {
  id: string
  name: string
  description: string
  status: string
  venueId: string
  startAt: string
  endAt: string
  eventType: string
}
export interface Details extends Show {
  sections: Section[]
  venueSize: {width: number; height: number}
}
export interface Booking {
  id: string
  eventId: string
  createdAt: string
  status: string
  totalPrice: number
  items: {eventSeatId: string; price: number}[]
}
export interface Payment {
  id: string
  bookingId: string
  status: string
  amount: number
  currency: string
  createdAt: string
  provider: string
}
export interface Ticket {
  id: string
  ticketNumber: string
  status: string
  eventName: string
  eventStartAt: string
  venueName: string
  sectionName: string
  rowNumber: number
  seatNumber: number
  price: number
}
export const types: Record<string,string> = {
  CONCERT:'Концерт', THEATER:'Театр', OPERA:'Опера', BALLET:'Балет',
  CINEMA:'Кино', SPORTS:'Спорт', OTHER:'Другое'
}
export const statuses: Record<string,string> = {
  DRAFT:'Черновик', PUBLISHED:'Опубликовано', CANCELLED:'Отменено', FINISHED:'Завершено',
  PENDING:'Ожидание', CONFIRMED:'Подтверждено', EXPIRED:'Срок истёк',
  SUCCEEDED:'Оплачено', FAILED:'Отказ', REFUNDED:'Возврат', ACTIVE:'Действителен', USED:'Использован'
}
export const date = (value:string) => new Date(value).toLocaleString('ru-RU', {
  day:'numeric', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit'
})
export const money = (value:number, currency='RUB') =>
  value.toLocaleString('ru-RU',{style:'currency',currency,minimumFractionDigits:0})

export interface Zone {name:string; rows:number; columns:number}
export function layout(zones:Zone[]) {
  const count = zones.reduce((sum,z)=>sum+z.rows*z.columns,0)
  if (!zones.length || count>1000 || zones.some(z=>
    !z.name.trim() || !Number.isInteger(z.rows) || !Number.isInteger(z.columns) ||
    z.rows<1 || z.columns<1 || z.rows>50 || z.columns>50)) {
    throw Error('Укажите названия секций и размеры от 1 до 50. Всего до 1000 мест.')
  }
  const width = Math.max(...zones.map(z=>z.columns))*36
  let height = 0
  const sections = zones.map(({name,rows,columns})=>{
    const y = height
    height += rows*36+42
    const seats = Array.from({length:rows*columns},(_,i)=>{
      const row = Math.floor(i/columns), col = i%columns
      return {rowNumber:row+1,seatNumber:col+1,x:col*36+3,y:row*36+36,
        width:30,height:30,rotation:0}
    })
    return {name,x:(width-columns*36)/2,y,width:columns*36,height:rows*36+42,rotation:0,seats}
  })
  return {width,height,sections}
}

export function pricing(sections:Section[], prices:Record<string,number>) {
  return sections.map(({id,seats})=>{
    const price = prices[id]
    if(!Number.isFinite(price) || price<0) throw Error('Укажите цену каждой секции')
    return {id,seats:seats.map(seat=>({seatId:seat.id,price}))}
  })
}
