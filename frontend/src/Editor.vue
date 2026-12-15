<script setup lang="ts">
import {computed,ref} from 'vue'
import {useRouter,useRoute} from 'vue-router'
import {useSession,useTask} from './api'
import {pricing,types,statuses,type Details,type Venue} from './domain'
import Hall from './Hall.vue'
const {request}=useSession(), {busy,error,run}=useTask(), router=useRouter()
const id=String(useRoute().params.id), fresh=id==='new',key=crypto.randomUUID()
const venues=ref<Venue[]>([]), venue=ref<Venue>(),event=ref<Details>()
const name=ref(''),description=ref(''),start=ref(''),end=ref(''),genre=ref('CONCERT'),venueId=ref('')
const prices=ref<Record<string,number>>({})
const dirty=computed(()=>{
  const e=event.value
  return e && (name.value!==e.name || description.value!==e.description ||
    start.value!==local(e.startAt) || end.value!==local(e.endAt))
})
function local(value:string){
  const d=new Date(value)
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
async function loadVenue(){
  venue.value=undefined
  if(!venueId.value) return
  const v=await request<Venue>('/venues/'+venueId.value)
  venue.value=v
  prices.value=Object.fromEntries(v.sections.map(s=>[s.id,1000]))
}
run(async()=>{
  if(fresh){
    venues.value=await request<Venue[]>('/venues')
    venueId.value=venues.value[0]?.id||''
  } else {
    const e=await request<Details>('/events/'+id+'/availability')
    event.value=e
    name.value=e.name
    description.value=e.description
    start.value=local(e.startAt)
    end.value=local(e.endAt)
    venueId.value=e.venueId
  }
  await loadVenue()
})
function save(){
  run(async()=>{
    if(end.value<=start.value) throw Error('Окончание должно быть позже начала')
    const info={name:name.value,description:description.value,
      startAt:new Date(start.value).toISOString(),endAt:new Date(end.value).toISOString()}
    if(fresh && venue.value){
      const created=await request<Details>('/events',{...info,venueId:venueId.value,eventType:genre.value,
        sections:pricing(venue.value.sections,prices.value)},key)
      await router.push('/admin/events/'+created.id)
    }else if(!fresh){
      await request('/events/'+id,info,undefined,'PATCH')
      await router.push('/admin')
    }
  })
}
function change(action:'publish'|'cancel'){
  if(action==='cancel'&&!confirm('Отменить мероприятие?')) return
  run(async()=>{
    await request('/events/'+id+'/'+action,undefined,undefined,'POST')
    await router.push('/admin')
  })
}
</script>
<template>
  <RouterLink to="/admin">← Мероприятия</RouterLink>
  <h1>{{fresh?'Новое мероприятие':'Редактирование'}}</h1>
  <p v-if="busy">Подождите…</p>
  <p v-if="fresh&&!venues.length&&!busy&&!error">Сначала <RouterLink to="/admin/venues/new">создайте площадку →</RouterLink></p>
  <form class="split" v-if="fresh?venues.length:event" @submit.prevent="save">
    <fieldset class="panel" :disabled="busy">
      <label>Название<input v-model.trim="name" required maxlength="255"></label>
      <label>Описание<textarea v-model.trim="description" required maxlength="255"></textarea></label>
      <label v-if="fresh">Жанр<select v-model="genre"><option v-for="(text,k) in types" :key="k" :value="k">{{text}}</option></select></label>
      <small>Время устройства · {{Intl.DateTimeFormat().resolvedOptions().timeZone}}</small>
      <label>Начало<input type="datetime-local" required v-model="start"></label>
      <label>Окончание<input type="datetime-local" required v-model="end"></label>
      <button :disabled="!name||!description||!venue">{{fresh?'Создать черновик':'Сохранить изменения'}}</button>
    </fieldset>
    <fieldset class="panel" :disabled="busy">
      <template v-if="fresh">
        <label>Площадка<select v-model="venueId" @change="run(loadVenue)">
          <option v-for="v in venues" :key="v.id" :value="v.id">{{v.name}}</option>
        </select></label>
        <label v-for="s in venue?.sections" :key="s.id">{{s.name}} · {{s.seats.length}} мест · цена в ₽
          <input required type="number" min="0" step="0.01" v-model.number="prices[s.id]">
        </label>
      </template>
      <template v-else-if="event">
        <span class="tag">{{statuses[event.status]}}</span>
        <h2>{{venue?.name}}</h2>
        <small v-if="dirty">Сохраните изменения перед публикацией.</small>
        <button type="button" :disabled="dirty" v-if="event.status==='DRAFT'" @click="change('publish')">Опубликовать</button>
        <button type="button" class="plain" v-if="['DRAFT','PUBLISHED'].includes(event.status)" @click="change('cancel')">Отменить событие</button>
      </template>
      <Hall v-if="venue" :size="venue" :sections="venue.sections"/>
    </fieldset>
  </form>
  <p v-if="error" role="alert">{{error}}</p>
</template>
