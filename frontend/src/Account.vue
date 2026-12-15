<script setup lang="ts">
import {ref,onUnmounted,computed} from 'vue'
import {useRoute} from 'vue-router'
import {useTask,useSession} from './api'
import {date,money,statuses,type Booking,type Payment,type Ticket} from './domain'
const route=useRoute(), kind=String(route.params.kind),id=String(route.params.id||'')
const title:Record<string,string>={bookings:'Бронирования',tickets:'Мои билеты',payments:'Платежи'}
const {request}=useSession(),{run,busy,error}=useTask()
const bookings=ref<Booking[]>([]),tickets=ref<Ticket[]>([]),payments=ref<Payment[]>([])
const attempted=ref(false)
const paid=computed(()=>payments.value.some(p=>['PENDING','SUCCEEDED','REFUNDED'].includes(p.status)))
let timer:number|undefined,disposed=false,checks=0
onUnmounted(()=>{disposed=true;clearTimeout(timer)})
async function read<T>():Promise<T[]>{
  if(id) return [await request<T>(route.path)]
  return request<T[]>(route.path)
}
async function load(){
  clearTimeout(timer)
  if(kind==='tickets') tickets.value=await read<Ticket>()
  if(kind==='payments') payments.value=await read<Payment>()
  if(kind==='bookings'){
    const rows=await read<Booking>()
    if(id) {
      payments.value=(await request<Payment[]>('/payments')).filter(p=>p.bookingId===id)
      if(!disposed && rows[0].status==='PENDING' && paid.value && checks++<8)
        timer=window.setTimeout(()=>run(load),3000)
    }
    bookings.value=rows
  }
}
function pay(){
  if(attempted.value||paid.value) return
  run(async()=>{
    attempted.value=true
    const payment=await request<Payment>('/payments',{bookingId:id},crypto.randomUUID())
    payments.value=[payment]
    await load()
  })
}
function cancel(){
  if(!confirm('Отменить бронирование?')) return
  run(async()=>{
    await request('/bookings/'+id+'/cancel',undefined,undefined,'POST')
    await load()
  })
}
run(load)
</script>
<template>
  <RouterLink v-if="id" :to="'/'+kind">← {{title[kind]}}</RouterLink>
  <div class="row"><h1>{{title[kind]}}</h1>
    <button class="plain push" :disabled="busy" @click="run(load)">Обновить</button>
  </div>
  <p role="alert" v-if="error">{{error}}</p>
  <p v-if="busy">Подождите…</p>
  <p v-else-if="!error&&!bookings.length&&!tickets.length&&!payments.length">Здесь пока пусто. <RouterLink to="/">К афише →</RouterLink></p>
  <article class="panel" v-for="b in bookings" :key="b.id">
    <span class="tag">{{statuses[b.status]}}</span>
    <h2>Бронь № {{b.id.slice(0,8)}} · {{money(b.totalPrice)}}</h2>
    <small>{{date(b.createdAt)}}</small>
    <RouterLink v-if="!id" :to="'/bookings/'+b.id">Подробнее →</RouterLink>
    <template v-else>
      <p>Мест · {{b.items.length}}　<RouterLink :to="'/events/'+b.eventId">Мероприятие ↗</RouterLink></p>
      <RouterLink class="button" v-if="b.status==='CONFIRMED'" to="/tickets">К билетам</RouterLink>
      <template v-if="b.status==='PENDING'">
        <p v-if="paid||attempted">Проверьте результат платежа ниже. Билеты появятся после подтверждения брони.</p>
        <template v-else>
          <small>Резерв примерно на 10 минут с момента создания</small>
          <button :disabled="busy" @click="pay">Оплатить {{money(b.totalPrice)}}</button>
          <button class="plain" :disabled="busy" @click="cancel">Отменить бронь</button>
        </template>
      </template>
    </template>
  </article>
  <article class="panel" v-for="p in payments" :key="p.id">
    <span class="tag">{{statuses[p.status]}}</span>
    <h2>{{money(p.amount,p.currency)}}</h2>
    <small>{{date(p.createdAt)}} · {{p.provider}}</small>
    <RouterLink v-if="kind==='payments'&&id" :to="'/bookings/'+p.bookingId">К брони →</RouterLink>
    <RouterLink v-else :to="'/payments/'+p.id">Платёж № {{p.id.slice(0,8)}} →</RouterLink>
  </article>
  <div class="grid">
    <article class="panel ticket" v-for="t in tickets" :key="t.id">
      <span class="tag">{{statuses[t.status]}}</span>
      <h2>{{t.eventName}}</h2>
      <small>{{date(t.eventStartAt)}} · {{t.venueName}}</small>
      <p>{{t.sectionName}} · ряд {{t.rowNumber}} · место {{t.seatNumber}}</p>
      <b>{{money(t.price)}}</b>
      <p v-if="id">№ {{t.ticketNumber}}</p>
      <RouterLink v-else :to="'/tickets/'+t.id">Открыть билет →</RouterLink>
    </article>
  </div>
</template>
