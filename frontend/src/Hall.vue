<script setup lang="ts">
import type {Box,Seat} from './domain'
type Spot=Box & Partial<Pick<Seat,'id'|'status'|'price'>> & Pick<Seat,'rowNumber'|'seatNumber'>
defineProps<{
  size:{width:number;height:number}
  sections:(Box & {name:string;seats:Spot[]})[]
  selected?:string[]
}>()
const emit=defineEmits<{pick:[id:string]}>()
const transform=(b:Box)=>'translate('+b.x+' '+b.y+') rotate('+b.rotation+' '+b.width/2+' '+b.height/2+')'
const label=(s:Spot)=>'Ряд '+s.rowNumber+', место '+s.seatNumber+(s.price!=null?', '+s.price+' ₽':'')
function pick(s:Spot){
  if(s.id && s.status==='AVAILABLE') emit('pick',s.id)
}
</script>
<template>
  <div class="hall">
    <div class="stage">СЦЕНА</div>
    <svg :viewBox="'0 0 '+size.width+' '+size.height" preserveAspectRatio="xMidYMid meet" aria-label="Схема зала">
      <g v-for="(section,i) in sections" :key="i" :transform="transform(section)">
        <text :x="section.width/2" y="21" :font-size="Math.min(15,section.width/Math.max(1,section.name.length))">{{section.name}}</text>
        <g v-for="(s,j) in section.seats" :key="s.id||j" :transform="transform(s)"
          :class="{spot:true,taken:selected&&s.status!=='AVAILABLE',chosen:selected?.includes(s.id||''),free:selected&&s.status==='AVAILABLE'}"
          :role="selected?'button':undefined" :tabindex="selected&&s.status==='AVAILABLE'?0:undefined"
          :aria-label="section.name+' '+label(s)" :aria-pressed="selected?.includes(s.id||'')"
          :aria-disabled="s.status!=='AVAILABLE'" @click="pick(s)" @keydown.enter.prevent="pick(s)" @keydown.space.prevent="pick(s)">
          <title>{{label(s)}}</title>
          <rect :width="s.width" :height="s.height" :rx="s.width/4"/>
          <line :x1="s.width*.18" :x2="s.width*.82" :y1="s.height*.88" :y2="s.height*.88" stroke="currentColor" opacity=".45" :stroke-width="s.height*.07"/><text :x="s.width/2" :y="s.height/2" dominant-baseline="central" :font-size="s.height*.42">{{selected&&s.status!=='AVAILABLE'?'×':s.seatNumber}}</text>
        </g>
      </g>
    </svg>
  </div>
</template>
