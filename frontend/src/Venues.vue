<script setup lang="ts">
import {ref} from 'vue'
import {useRouter,useRoute} from 'vue-router'
import {useSession,useTask} from './api'
import type {Venue} from './domain'
import PlanEditor from './PlanEditor.vue'
import {problem,type Plan} from './plan'
import Hall from './Hall.vue'
const {request}=useSession(),{busy,error,run}=useTask(),router=useRouter()
const id=useRoute().params.id, fresh=id==='new'
const venues=ref<Venue[]>([]), venue=ref<Venue>(),name=ref(''),description=ref('')
const plan=ref<Plan>({width:1000,height:800,sections:[]})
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
  if(fresh && problem(plan.value)) return
  run(async()=>{
    const info={name:name.value,description:description.value}
    if(fresh) await request('/venues',{...info,...plan.value},key)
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
    <form @submit.prevent="save" v-if="fresh||venue">
      <fieldset class="panel metadata" :disabled="busy">
        <label>Название<input v-model.trim="name" required maxlength="255"></label>
        <label>Описание<textarea v-model.trim="description" required maxlength="255"></textarea></label>
        <button :disabled="(fresh && !!problem(plan))||!name||!description">Сохранить</button>
      </fieldset>
      <fieldset v-if="fresh" :disabled="busy"><PlanEditor :plan="plan"/></fieldset>
      <div v-else-if="venue" class="panel"><Hall :size="venue" :sections="venue.sections"/></div>
    </form>
  </template>
  <p v-if="error" role="alert">{{error}}</p>
  <p v-if="busy">Подождите…</p>
</template>
<style scoped>
.metadata{display:flex;align-items:end;gap:14px;flex-wrap:wrap;padding:16px}
.metadata label{flex:1 1 240px;margin:0}
.metadata textarea{min-height:48px;height:48px}
</style>