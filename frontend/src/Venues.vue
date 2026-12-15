<script setup lang="ts">
import {ref,computed} from 'vue'
import {useRouter,useRoute} from 'vue-router'
import {useSession,useTask} from './api'
import {layout,type Venue} from './domain'
import Hall from './Hall.vue'
const {request}=useSession(),{busy,error,run}=useTask(),router=useRouter()
const id=useRoute().params.id, fresh=id==='new'
const venues=ref<Venue[]>([]), venue=ref<Venue>(),name=ref(''),description=ref('')
const zones=ref([{name:'Партер',rows:5,columns:8}])
const preview=computed(()=>{
  if(!fresh) return venue.value
  try {return layout(zones.value)} catch {return undefined}
})
const key=crypto.randomUUID()
if(!fresh) run(async()=>{
  if(!id) venues.value=await request<Venue[]>('/venues')
  else {
    const v=await request<Venue>('/venues/'+id)
    venue.value=v
    name.value=v.name
    description.value=v.description
  }
})
function save(){
  run(async()=>{
    const info={name:name.value,description:description.value}
    if(fresh) await request('/venues',{...info,...layout(zones.value)},key)
    else await request('/venues/'+id,info,undefined,'PATCH')
    await router.push('/admin/venues')
  })
}
</script>
<template>
  <div v-if="!id">
    <div class="row"><h1>Площадки</h1><RouterLink class="button push" to="/admin/venues/new">＋ Площадка</RouterLink></div>
    <div class="panel">
      <RouterLink class="entry" v-for="v in venues" :key="v.id" :to="'/admin/venues/'+v.id">
        <div><h2>{{v.name}}</h2><small>{{v.description}}</small></div><b class="push">Открыть →</b>
      </RouterLink>
      <p v-if="!venues.length&&!busy&&!error">Создайте первую площадку для мероприятий.</p>
    </div>
  </div>
  <template v-else>
    <RouterLink to="/admin/venues">← Площадки</RouterLink>
    <h1>{{fresh?'Новая площадка':venue?.name}}</h1>
    <form class="split" @submit.prevent="save" v-if="fresh||venue">
      <fieldset class="panel" :disabled="busy">
        <label>Название<input v-model.trim="name" required maxlength="255"></label>
        <label>Описание<textarea v-model.trim="description" required maxlength="255"></textarea></label>
        <template v-if="fresh">
          <div class="zone" v-for="(z,i) in zones" :key="i">
            <label>Секция {{i+1}}<input v-model.trim="z.name" required maxlength="80"></label>
            <div class="row">
              <label>Рядов<input type="number" v-model.number="z.rows" min="1" max="50" required></label>
              <label>Мест в ряду<input type="number" v-model.number="z.columns" min="1" max="50" required></label>
              <button type="button" class="plain" v-if="zones.length>1" @click="zones.splice(i,1)">Удалить</button>
            </div>
          </div>
          <button type="button" class="plain" @click="zones.push({name:'',rows:3,columns:8})">＋ Секция</button>
          <small>До 1000 мест. После создания схема фиксируется.</small>
        </template>
        <button :disabled="!preview||!name||!description">Сохранить</button>
      </fieldset>
      <div class="panel"><Hall v-if="preview" :size="preview" :sections="preview.sections"/><p v-else>Заполните секции и проверьте число мест.</p></div>
    </form>
  </template>
  <p v-if="error" role="alert">{{error}}</p>
  <p v-if="busy">Подождите…</p>
</template>
