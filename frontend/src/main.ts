import {createApp} from 'vue'
import {createPinia} from 'pinia'
import {createRouter,createWebHistory} from 'vue-router'
import App from './App.vue'
import {useSession} from './api'
import '@fontsource-variable/inter'
import './style.css'

const catalogue = ()=>import('./Catalogue.vue')
const router=createRouter({
  history:createWebHistory(),
  scrollBehavior:()=>({top:0}),
  routes:[
    {path:'/login',component:()=>import('./Login.vue')},
    {path:'/',component:catalogue},
    {path:'/events/:id',component:()=>import('./Event.vue')},
    {path:'/:kind(bookings|payments|tickets)/:id?',component:()=>import('./Account.vue')},
    {path:'/admin',component:catalogue},
    {path:'/admin/venues/:id?',component:()=>import('./Venues.vue')},
    {path:'/admin/events/:id',component:()=>import('./Editor.vue')},
    {path:'/:pathMatch(.*)*',redirect:'/'}
  ]
})
router.beforeEach(to=>{
  const session=useSession()
  if(!session.user && to.path!='/login') return '/login'
  if(session.user && to.path==='/login') return '/'
  if(to.path.startsWith('/admin') && !session.admin) return '/'
})
createApp(App).use(createPinia()).use(router).mount('#app')
