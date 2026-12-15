<script setup lang="ts">
import {ref} from 'vue'
import {useRouter} from 'vue-router'
import {useSession,useTask} from './api'
const session=useSession(), router=useRouter(), {busy,error,run}=useTask()
const register=ref(false), email=ref(''), password=ref(''), firstName=ref(''), lastName=ref('')
function submit(){
  run(async()=>{
    if(register.value){
      await session.request('/auth/register',{email:email.value,password:password.value,
        firstName:firstName.value,lastName:lastName.value})
      register.value=false
    }
    await session.login(email.value,password.value)
    await router.replace('/')
  })
}
</script>
<template>
  <section class="login split">
    <div class="cover hero"><span>БИЛЕТЫ НА СОБЫТИЯ</span><strong>Вечер<br>начинается<br>здесь.</strong></div>
    <form class="panel" @submit.prevent="submit">
      <h1>{{ register?'Регистрация':'Вход' }}</h1>
      <template v-if="register">
        <label>Имя<input v-model.trim="firstName" required maxlength="100" autocomplete="given-name"></label>
        <label>Фамилия<input v-model.trim="lastName" required maxlength="100" autocomplete="family-name"></label>
      </template>
      <label>Почта<input type="email" required v-model.trim="email" autocomplete="email"></label>
      <label>Пароль<input type="password" required v-model="password" minlength="8" maxlength="100" :autocomplete="register?'new-password':'current-password'"></label>
      <p role="alert" v-if="error">{{error}}</p>
      <button :disabled="busy">{{register?'Создать аккаунт':'Войти'}}</button>
      <button type="button" class="plain" :disabled="busy" @click="register=!register;error=''">{{register?'Уже есть аккаунт':'Зарегистрироваться'}}</button>
    </form>
  </section>
</template>
