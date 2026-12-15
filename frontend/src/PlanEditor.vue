<script setup lang="ts">
import {computed,ref} from 'vue'
import {layout,type Box} from './domain'
import {move,rotate,towardScreen,problem,type Area,type Chair,type Plan} from './plan'

const {plan}=defineProps<{plan:Plan}>()
const svg=ref<SVGSVGElement>()
const section=ref<Area>(), chair=ref<Chair>()
const target=computed(()=>chair.value??section.value)
const count=computed(()=>plan.sections.reduce((n,a)=>n+a.seats.length,0))
const rows=ref(4), columns=ref(8), zoom=ref(1)
const notice=ref('')
const fields={x:'X',y:'Y',width:'Ширина',height:'Высота'}
const transform=(b:Box)=>`translate(${b.x} ${b.y}) rotate(${b.rotation} ${b.width/2} ${b.height/2})`

function select(a?:Area,s?:Chair){
  section.value=a
  chair.value=s
  notice.value=''
}
function addArea(){
  const width=Math.min(plan.width,360),height=Math.min(plan.height,240)
  const area:Area={name:'Секция '+(plan.sections.length+1),width,height,x:0,y:0,rotation:0,seats:[]}
  const index=plan.sections.length
  const across=Math.max(1,Math.floor(plan.width/(width+20)))
  move(plan,area,(plan.width-across*(width+20))/2+10+(index%across)*(width+20),
    50+Math.floor(index/across)*(height+20))
  plan.sections.push(area)
  select(plan.sections.at(-1))
}
function addSeats(a:Area,single=false){
  notice.value=''
  const r=single?1:rows.value,c=single?1:columns.value
  if(![r,c].every(n=>Number.isInteger(n)&&n>=1&&n<=50)||count.value+r*c>1000){
    notice.value='От 1 до 50 рядов и мест в ряду. Всего до 1000 мест.'
    return
  }
  const last=Math.max(0,...a.seats.map(s=>s.rowNumber))
  const grid=layout([{name:'grid',rows:r,columns:c}]).sections[0]
  let x=Math.floor((a.width-grid.width)/2),y=Math.max(0,...a.seats.map(s=>s.y+s.height-28))
  if(single){
    const prev=chair.value??a.seats.at(-1)
    if(prev){
      const next=prev.x+prev.width+6
      if(next+prev.width+7<=a.width){
        const seat={...prev,x:next,seatNumber:1+Math.max(...a.seats.filter(s=>s.rowNumber===prev.rowNumber).map(s=>s.seatNumber))}
        a.seats.push(seat)
        select(a,a.seats.at(-1))
        return
      }
    }
  }
  if(x<4||y+grid.height+2>a.height){
    notice.value='Недостаточно места. Увеличьте секцию или уменьшите число рядов и мест.'
    return
  }
  for(const s of grid.seats) a.seats.push({...s,x:s.x+x,y:s.y+y,rowNumber:last+s.rowNumber})
  select(a,single?a.seats.at(-1):undefined)
}
function face(a:Area,s?:Chair){
  for(const b of s?[s]:a.seats) b.rotation=towardScreen(plan,a,b)
}
function remove(a:Area,s?:Chair){
  if(s){
    a.seats.splice(a.seats.indexOf(s),1)
    select(a)
  }else if(!a.seats.length||confirm('Удалить секцию вместе с местами?')){
    plan.sections.splice(plan.sections.indexOf(a),1)
    select()
  }
}
let drag:{id:number;x:number;y:number;left:number;top:number}|undefined
function point(e:PointerEvent){
  return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.value!.getScreenCTM()!.inverse())
}
function start(e:PointerEvent,a:Area,s?:Chair){
  if(e.button!==0||drag) return
  select(a,s)
  const p=point(e),b=s??a
  drag={id:e.pointerId,x:p.x,y:p.y,left:b.x,top:b.y}
  svg.value!.setPointerCapture(e.pointerId)
}
function slide(e:PointerEvent){
  if(!drag||drag.id!==e.pointerId||!target.value||!section.value) return
  const p=point(e)
  const delta=rotate(p.x-drag.x,p.y-drag.y,chair.value?-section.value.rotation:0)
  move(chair.value?section.value:plan,target.value,drag.left+delta.x,drag.top+delta.y)
}
</script>
<template>
  <div class="workspace">
    <div class="panel board">
      <div class="row"><strong>Схема зала</strong><small>{{plan.sections.length}} секц. · {{count}} мест</small>
        <div class="push">
          <button type="button" class="plain" aria-label="Уменьшить" @click="zoom=Math.max(1,zoom-.5)">−</button>
          <button type="button" class="plain" title="Вся площадка" @click="zoom=1">{{zoom*100}}%</button>
          <button type="button" class="plain" aria-label="Увеличить" @click="zoom=Math.min(5,zoom+.5)">+</button>
        </div>
      </div>
      <div class="viewport">
        <svg ref="svg" :viewBox="`0 0 ${plan.width||1} ${plan.height||1}`" :style="{width:zoom*100+'%',height:zoom*100+'%'}"
          @pointerdown.self="select()" @pointermove="slide" @lostpointercapture="drag=undefined">
          <defs><pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#d2cfea"/></pattern></defs>
          <rect width="100%" height="100%" fill="url(#dots)" stroke="#bdb9cf" @pointerdown="select()"/>
          <g pointer-events="none" :transform="`translate(${plan.width/2} 0) scale(${Math.min(plan.width/600,plan.height/300)})`">
            <path d="M-120 4 Q0 -3 120 4" stroke="#483e79" fill="none" stroke-width="4"/>
            <text y="22" font-size="10" letter-spacing="3">ЭКРАН</text>
          </g>
          <text v-if="!plan.sections.length" x="50%" y="50%" :font-size="plan.width/40">Добавьте первую секцию</text>
          <g v-for="(a,i) in plan.sections" :key="i" :transform="transform(a)" @pointerdown.stop="start($event,a)">
            <rect :width="a.width" :height="a.height" rx="10" :fill="section===a?'#eeebff':'#f6f6fb'" :stroke="section===a?'#563bdb':'#9391aa'" stroke-width="2"/>
            <text :x="a.width/2" y="22" :font-size="Math.min(16,a.width/(a.name.length+1))">{{a.name}}</text>
            <g v-for="(s,j) in a.seats" :key="j" :transform="transform(s)" @pointerdown.stop="start($event,a,s)">
              <rect :width="s.width" :height="s.height" :rx="s.width/5" :fill="chair===s?'#39239f':'#8472e3'"/>
              <path :d="`M${s.width*.18} ${s.height*.86} h${s.width*.64}`" stroke="white" :stroke-width="s.height*.08"/>
              <text :x="s.width/2" :y="s.height*.59" fill="white" :font-size="Math.min(s.height*.45,s.width/String(s.seatNumber).length)">{{s.seatNumber}}</text>
            </g>
          </g>
        </svg>
      </div>
      <small>Тяните за фон секции или за кресло. Белая линия обозначает спинку. Нажмите на процент, чтобы увидеть весь зал.</small>
    </div>
    <aside class="panel">
      <strong>Площадка</strong>
      <div class="pair">
        <label>Ширина<input type="number" min="1" required v-model.number="plan.width"></label>
        <label>Высота<input type="number" min="1" required v-model.number="plan.height"></label>
      </div>
      <button type="button" @click="addArea" :disabled="!plan.width||!plan.height">＋ Секция</button>
      <label v-if="plan.sections.length">Секции
        <select :value="section?plan.sections.indexOf(section):-1" @change="select(plan.sections[Number(($event.target as HTMLSelectElement).value)])">
          <option value="-1">Вся площадка</option>
          <option v-for="(a,i) in plan.sections" :key="i" :value="i">{{a.name}} · {{a.seats.length}} мест</option>
        </select>
      </label>
      <template v-if="section&&target">
        <button v-if="chair" type="button" class="plain" @click="select(section)">← К секции</button>
        <div v-if="chair" class="pair">
          <label>Ряд<input type="number" min="1" required v-model.number="chair.rowNumber"></label>
          <label>Место<input type="number" min="1" required v-model.number="chair.seatNumber"></label>
        </div>
        <label v-else>Название секции<input required maxlength="80" v-model="section.name"></label>
        <div class="pair">
          <label v-for="(label,k) in fields" :key="k">{{label}}
            <input type="number" required :min="k==='width'||k==='height'?1:undefined" v-model.number="target[k]">
          </label>
          <label>Поворот, °<input type="number" required v-model.number="target.rotation"></label>
          <button type="button" class="plain" :disabled="!section.seats.length" @click="face(section,chair)">{{chair?'К экрану':'Все к экрану'}}</button>
        </div>
        <div v-if="!chair" class="pair">
          <label>Рядов<input type="number" v-model.number="rows"></label>
          <label>Мест в ряду<input type="number" v-model.number="columns"></label>
        </div>
        <button v-if="!chair" type="button" @click="addSeats(section)">Добавить ряды</button>
        <button type="button" class="plain" @click="addSeats(section,true)">＋ Место</button>
        <button type="button" class="delete" @click="remove(section,chair)">Удалить {{chair?'место':'секцию'}}</button>
      </template>
      <small role="status">{{notice||problem(plan)||'После сохранения схема фиксируется.'}}</small>
    </aside>
  </div>
</template>
<style scoped>
.workspace{display:grid;grid-template-columns:1fr 315px;gap:16px;align-items:start}
.panel{padding:16px;margin:0}
.board{position:sticky;top:10px}
.viewport{height:clamp(320px,62vh,720px);overflow:auto;background:#fafaff;margin-top:12px;border-radius:10px}
svg{display:block;user-select:none;text-anchor:middle}
svg g{cursor:grab;touch-action:none}
svg g:active{cursor:grabbing}
text{pointer-events:none}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:0 10px;align-items:end}
label{margin:5px 0;font-size:13px;gap:3px}
input,select,button{padding:8px 10px;font-size:14px}
button{margin-right:4px}
.delete{background:white;color:#ae3535}
@media(max-width:850px){.workspace{grid-template-columns:1fr}.board{position:static}.viewport{height:42vh}}
</style>
