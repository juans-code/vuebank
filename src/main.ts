import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { useAuthStore } from './stores/auth'
import { reportar } from './lib/errors'
import './style.css'

window.addEventListener('unhandledrejection', (event) => {
  reportar(event.reason, 'promesa')
})

async function bootstrap() {
  const app = createApp(App)
  const pinia = createPinia()

  app.use(pinia)

  const auth = useAuthStore(pinia)
  try {
    await auth.init()
  } catch (error) {
    reportar(error, 'auth-init')
  }

  app.config.errorHandler = (error, _instance, info) => {
    reportar(error, `vue: ${info}`)
  }

  app.use(router)
  app.mount('#app')
}

void bootstrap()
