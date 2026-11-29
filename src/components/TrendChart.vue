<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { EChartsCoreOption } from 'echarts'
import type { DashboardTrend } from '../types'
import { formatShortDate } from '../utils/format'

echarts.use([LineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer])

const props = withDefaults(defineProps<{ data: DashboardTrend[]; height?: number }>(), { height: 300 })
const container = ref<HTMLDivElement>()
let chart: echarts.ECharts | null = null
let observer: ResizeObserver | null = null
let themeObserver: MutationObserver | null = null

function render(): void {
  if (!chart || !container.value) return
  const dark = document.documentElement.dataset.theme === 'dark'
  const axisColor = dark ? '#94a3b8' : '#64748b'
  const splitColor = dark ? '#29364a' : '#e2e8f0'
  const option: EChartsCoreOption = {
    animationDuration: 450,
    color: ['#2563eb', '#10b981'],
    tooltip: {
      trigger: 'axis', confine: true, backgroundColor: dark ? '#151e2e' : '#ffffff',
      borderColor: dark ? '#29364a' : '#e7ebf2', textStyle: { color: dark ? '#e8eef8' : '#172033' }
    },
    legend: { top: 0, right: 4, icon: 'roundRect', itemWidth: 12, itemHeight: 5, textStyle: { fontSize: 12, color: axisColor } },
    grid: { top: 44, right: 20, bottom: 12, left: 20, containLabel: true },
    xAxis: {
      type: 'category', boundaryGap: false,
      data: props.data.map((item) => formatShortDate(item.date)),
      axisLine: { lineStyle: { color: dark ? '#344359' : '#cbd5e1' } },
      axisTick: { show: false }, axisLabel: { color: axisColor, fontSize: 11 }
    },
    yAxis: {
      type: 'value', minInterval: 1,
      splitLine: { lineStyle: { type: 'dashed', color: splitColor } },
      axisLabel: { color: axisColor, fontSize: 11 }
    },
    series: [
      { name: '访问量 PV', type: 'line', smooth: 0.35, showSymbol: false, data: props.data.map((item) => item.pv), areaStyle: { opacity: 0.1 } },
      { name: '独立访客 UV', type: 'line', smooth: 0.35, showSymbol: false, data: props.data.map((item) => item.uv) }
    ]
  }
  chart.setOption(option, { notMerge: true })
}

watch(() => props.data, render, { deep: true })
onMounted(() => {
  if (!container.value) return
  chart = echarts.init(container.value)
  observer = new ResizeObserver(() => chart?.resize())
  observer.observe(container.value)
  themeObserver = new MutationObserver(render)
  themeObserver.observe(document.documentElement, { attributeFilter: ['data-theme'] })
  render()
})
onBeforeUnmount(() => {
  observer?.disconnect()
  themeObserver?.disconnect()
  chart?.dispose()
})
</script>

<template>
  <div v-if="data.length" ref="container" class="trend-chart" :style="{ height: `${height}px` }" />
  <el-empty v-else description="暂无趋势数据" :image-size="72" />
</template>
