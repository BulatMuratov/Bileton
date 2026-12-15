<script setup lang="ts">
import {ref,onMounted} from 'vue'
import {useRoute} from 'vue-router'
import {useSession,useTask} from './api'
import {types,statuses,date,type Show,type Venue} from './domain'
const admin=useRoute().path==='/admin'
const {request}=useSession(), {busy,error,run}=useTask()
const shows=ref<Show[]>([]), venues=ref<Venue[]>([]), genres=ref(Object.keys(types))
const venueId=ref(''), genre=ref(''), from=ref(''), status=ref(admin?'':'PUBLISHED'), page=ref(0)
function load(index=0){
  run(async()=>{
    const q=new URLSearchParams({page:String(index),size:'12',sort:'startAt,asc'})
    if(status.value) q.set('status',status.value)
    if(genre.value) q.set('eventType',genre.value)
    if(venueId.value) q.set('venueId',venueId.value)
    if(from.value) q.set('from',new Date(from.value+'T00:00').toISOString())
    const [events,places,list]=await Promise.all([
      request<Show[]>('/events?'+q),request<Venue[]>('/venues'),request<string[]>('/events/types')
    ])
    shows.value=events
    venues.value=places
    genres.value=list
    page.value=index
  })
}
onMounted(()=>load())
</script>
<template>
  <div class="row"><h1>{{admin?'Мероприятия':'Афиша'}}</h1>
    <RouterLink v-if="admin" class="button push" to="/admin/events/new">＋ Мероприятие</RouterLink>
  </div>
  <fieldset class="row filters" :disabled="busy" @change="load()">
    <select aria-label="Жанр" v-model="genre"><option value="">Все жанры</option><option v-for="g in genres" :key="g" :value="g">{{types[g]||g}}</option></select>
    <select aria-label="Площадка" v-model="venueId"><option value="">Все площадки</option><option v-for="v in venues" :key="v.id" :value="v.id">{{v.name}}</option></select>
    <select v-if="admin" aria-label="Статус" v-model="status"><option value="">Все статусы</option><option v-for="s in ['DRAFT','PUBLISHED','CANCELLED','FINISHED']" :key="s" :value="s">{{statuses[s]}}</option></select>
    <label class="row">С <input type="date" v-model="from"></label>
  </fieldset>
  <p v-if="error" role="alert">{{error}} <button class="plain" @click="load()">Обновить</button></p>
  <p v-else-if="busy">Загружаем мероприятия…</p>
  <p v-else-if="!shows.length">Мероприятий не найдено.</p>
  <div :class="admin?'panel':'grid'" v-if="shows.length">
    <RouterLink v-for="e in shows" :key="e.id" :class="admin?'entry':'show'" :to="(admin?'/admin/events/':'/events/')+e.id">
      <div class="cover" :class="'art'+(parseInt(e.id[0],16)%3)">
        <span>{{types[e.eventType]}}</span><strong>{{e.name}}</strong>
      </div>
      <div><h2>{{e.name}}</h2><small>{{date(e.startAt)}} · {{venues.find(v=>v.id===e.venueId)?.name}}</small></div>
      <span class="tag push" v-if="admin">{{statuses[e.status]}} →</span>
    </RouterLink>
  </div>
  <div class="row filters" v-if="page || shows.length===12">
    <button class="plain" :disabled="busy||!page" @click="load(page-1)">← Назад</button>
    {{page+1}}
    <button class="plain" :disabled="busy||shows.length!==12" @click="load(page+1)">Далее →</button>
  </div>
</template>
