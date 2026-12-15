import {ref} from 'vue'
import {defineStore} from 'pinia'

interface Tokens {accessToken:string; refreshToken:string}
const sessionKey = 'bileton.session'

export const useSession = defineStore('session',()=>{
  const user = ref('')
  const admin = ref(false)
  let tokens:Tokens|null = null
  let refreshing:Promise<void>|undefined

  function set(pair:Tokens|null) {
    if(pair) {
      const payload = pair.accessToken.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')
      const claims = JSON.parse(atob(payload))
      user.value = claims.sub
      admin.value = claims.role==='ADMIN'
      sessionStorage.setItem(sessionKey,JSON.stringify(pair))
    } else {
      user.value=''
      admin.value=false
      sessionStorage.removeItem(sessionKey)
    }
    tokens=pair
  }
  try { set(JSON.parse(sessionStorage.getItem(sessionKey)||'null')) }
  catch { set(null) }

  async function request<T=void>(path:string, body?:unknown, key?:string,
    method=body===undefined?'GET':'POST', retry=true):Promise<T> {
    const current = tokens
    const secured = !path.startsWith('/auth/') || path==='/auth/logout'
    const headers:Record<string,string> = {}
    if(body!==undefined) headers['Content-Type']='application/json'
    if(key) headers['Idempotency-Key']=key
    if(secured && current) headers.Authorization='Bearer '+current.accessToken
    const res = await fetch('/api'+path,{
      headers,method,body:JSON.stringify(body),signal:AbortSignal.timeout(20000)
    }).catch(()=>{throw Error('Сервер не ответил. Проверьте состояние операции перед повтором.')})
    if(res.status===401 && secured && current && retry) {
      if(current===tokens) {
        refreshing ??= request<Tokens>('/auth/refresh',{refreshToken:current.refreshToken})
          .then(pair=>{if(tokens===current) set(pair)})
          .catch(()=>{if(tokens===current) set(null)})
          .finally(()=>{refreshing=undefined})
        await refreshing
      }
      if(tokens && path!=='/auth/logout') return request<T>(path,body,key,method,false)
      if(tokens && path==='/auth/logout') return request<T>(path,{refreshToken:tokens.refreshToken},key,method,false)
    }
    const text=await res.text()
    let data
    try {data=JSON.parse(text)} catch {data=null}
    if(!res.ok){
      if(res.status===401 && secured && tokens===current) set(null)
      const errors:Record<number,string>={
        401:'Проверьте почту и пароль',403:'Недостаточно прав',
        404:'Запись не найдена',409:'Данные изменились. Обновите страницу.'
      }
      throw Error(errors[res.status] || (res.status<500 && data?.message) || 'Ошибка сервера '+res.status)
    }
    if(text && data===null) throw Error('Неожиданный ответ API')
    return data as T
  }
  async function login(email:string,password:string){
    set(await request<Tokens>('/auth/login',{email,password}))
  }
  async function logout(){
    const refreshToken=tokens?.refreshToken
    try {
      if(refreshToken) await request('/auth/logout',{refreshToken})
    } finally {set(null)}
  }
  return {user,admin,request,login,logout}
})

export function useTask(){
  const error=ref(''), busy=ref(false)
  async function run(fn:()=>Promise<unknown>){
    if(busy.value) return
    error.value=''
    busy.value=true
    try {await fn()} catch(e){error.value=e instanceof Error?e.message:'Ошибка запроса'}
    finally {busy.value=false}
  }
  return {error,busy,run}
}
