<script setup lang="ts">
import {watch} from 'vue'
import {useRouter,useRoute} from 'vue-router'
import {useSession} from './api'
function logout() {
  session.logout().catch(() => window.alert('Сеанс завершён локально. Сервер не подтвердил выход.'))
}
const session=useSession(), router=useRouter(), route=useRoute()
watch(()=>session.user,user=>{if(!user) router.replace('/login')})
</script>
<template>
  <header><div class="wrap row">
    <RouterLink class="brand" to="/"><i>В</i>bileton</RouterLink>
    <template v-if="session.user">
      <nav class="row">
        <template v-if="route.path.startsWith('/admin')">
          <RouterLink to="/admin">Мероприятия</RouterLink>
          <RouterLink to="/admin/venues">Площадки</RouterLink>
          <RouterLink to="/">К афише ↗</RouterLink>
        </template>
        <template v-else>
          <RouterLink to="/">Афиша</RouterLink>
          <RouterLink to="/bookings">Брони</RouterLink>
          <RouterLink to="/tickets">Билеты</RouterLink>
          <RouterLink to="/payments">Платежи</RouterLink>
          <RouterLink v-if="session.admin" to="/admin">Управление</RouterLink>
        </template>
      </nav>
      <button class="plain push" @click="logout">Выйти</button>
    </template>
  </div></header>
  <main class="wrap"><RouterView :key="route.path"/></main>
</template>
