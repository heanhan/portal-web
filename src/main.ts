import { createApp } from 'vue'
import { createPinia } from 'pinia'
import {
  ElAlert, ElAvatar, ElBadge, ElButton, ElConfigProvider, ElDatePicker, ElDialog,
  ElDrawer, ElEmpty, ElForm, ElFormItem, ElInput, ElInputNumber, ElOption, ElPagination, ElRadio, ElRadioButton, ElRadioGroup,
  ElResult, ElSelect, ElSkeleton, ElSwitch, ElTable, ElTableColumn, ElTag
} from 'element-plus'
import 'element-plus/dist/index.css'
import './styles.css'
import App from './App.vue'
import router from './router'
import { usePreferencesStore, applyPreferences } from './stores/preferences'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)
app.use(router)
const components = [
  ElAlert, ElAvatar, ElBadge, ElButton, ElConfigProvider, ElDatePicker, ElDialog,
  ElDrawer, ElEmpty, ElForm, ElFormItem, ElInput, ElInputNumber, ElOption,
  ElPagination, ElRadio, ElRadioButton, ElRadioGroup, ElResult, ElSelect,
  ElSkeleton, ElSwitch, ElTable, ElTableColumn, ElTag
]
components.forEach((component) => app.component(component.name!, component))
applyPreferences(usePreferencesStore(pinia).preferences)
app.mount('#app')
