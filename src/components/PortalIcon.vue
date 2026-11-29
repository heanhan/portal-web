<script setup lang="ts">
import { computed } from 'vue'
import {
  Activity, AppWindow, Bell, BookOpen, Boxes, CalendarDays, ChartLine, CircleHelp,
  ClipboardList, Cloud, Code2, Database, FileText, FolderKanban, Gauge, Globe2,
  Heart, History, LayoutDashboard, LayoutGrid, ListTodo, LockKeyhole, Mail,
  Megaphone, Monitor, Moon, Network, Radio, RefreshCw, Search, Server, Settings2,
  ShieldCheck, Sparkles, Star, Sun, UserRound, UsersRound, Wifi, Workflow,
  type LucideIcon
} from 'lucide-vue-next'

const props = withDefaults(defineProps<{ name?: string; size?: number; strokeWidth?: number }>(), {
  name: 'AppWindow', size: 22, strokeWidth: 1.8
})

const icons: Record<string, LucideIcon> = {
  Activity, AppWindow, Bell, BookOpen, Boxes, CalendarDays, ChartLine, CircleHelp,
  ClipboardList, Cloud, Code2, Database, FileText, FolderKanban, Gauge, Globe2,
  Heart, History, LayoutDashboard, LayoutGrid, ListTodo, LockKeyhole, Mail,
  Megaphone, Monitor, Moon, Network, Radio, RefreshCw, Search, Server, Settings2,
  ShieldCheck, Sparkles, Star, Sun, UserRound, UsersRound, Wifi, Workflow
}

const image = computed(() => {
  const name = props.name?.trim() || ''
  return /^(https?:\/\/|data:image\/|blob:|\/)/i.test(name) || /\.(png|jpe?g|gif|webp|svg)$/i.test(name)
})
const iconComponent = computed(() => icons[props.name || ''] || AppWindow)
</script>

<template>
  <img v-if="image" class="portal-icon-image" :src="name" :alt="name" loading="lazy" />
  <span v-else-if="name && /^\p{Extended_Pictographic}{1,3}/u.test(name)" class="portal-icon-emoji" :style="{ fontSize: `${size}px` }">{{ name }}</span>
  <component :is="iconComponent" v-else :size="size" :stroke-width="strokeWidth" aria-hidden="true" />
</template>
