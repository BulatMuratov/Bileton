<script setup lang="ts">
import {ref,computed} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {useSession,useTask} from './api'
import {date,money,type Details,type Venue,type Booking} from './domain'
import Hall from './Hall.vue'
const id=useRoute().params.id,router=useRouter()
const {request}=useSession(),{busy,error,run}=useTask()
const event=ref<Details>(),venue=ref<Venue>(),selected=ref<string[]>([])
const seats=computed(()=>event.value?.sections.flatMap(section=>section.seats
  .filter(s=>selected.value.includes(s.id)).map(s=>({...s,zone:section.name})))||[])
function pick(id:string){
  if(busy.value) return
  selected.value=selected.value.includes(id)?selected.value.filter(x=>x!==id):[...selected.value,id]
}
function load(){
  run(async()=>{
    selected.value=[]
    const e=await request<Details>('/events/'+id+'/availability')
    venue.value=await request<Venue>('/venues/'+e.venueId)
    event.value=e
  })
}
function book(){
  run(async()=>{
    const result=await request<Booking>('/bookings',{eventId:id,eventSeatIds:selected.value})
    await router.push('/bookings/'+result.id)
  })
}
load()
</script>
<template>
  <RouterLink to="/">← Афиша</RouterLink>
  <p v-if="error" role="alert">{{error}} <button class="plain" @click="load">Обновить места</button></p>
  <p v-if="busy">Подождите…</p>
  <template v-if="event">
    <h1>{{event.name}}</h1>
    <b>{{date(event.startAt)}} · {{venue?.name}}</b>
    <p>{{event.description}}</p>
    <div v-if="event.status==='PUBLISHED'&&Date.parse(event.startAt)>Date.now()" class="split">
      <div class="panel">
        <Hall :sections="event.sections" :size="event.venueSize" :selected="selected" @pick="pick"/>
        <small>× Занято · Фиолетовым отмечены выбранные места</small>
        <div v-for="section in event.sections" :key="section.id">
          {{section.name}} · {{Array.from(new Set(section.seats.map(s=>money(s.price)))).join(' / ')}}
        </div>
      </div>
      <div class="panel">
        <h2>Ваши места</h2>
        <p v-if="!seats.length">Выберите места на схеме зала.</p>
        <button class="entry plain" v-for="s in seats" :key="s.id" @click="pick(s.id)">
          {{s.zone}} · ряд {{s.rowNumber}}, место {{s.seatNumber}} · {{money(s.price)}} ×
        </button>
        <h2>{{money(seats.reduce((total,s)=>total+s.price,0))}}</h2>
        <button :disabled="busy||!selected.length" @click="book">Забронировать</button>
        <small>Резерв примерно на 10 минут</small>
      </div>
    </div>
    <p v-else>Продажа билетов закрыта.</p>
  </template>
</template>
