import { onUnmounted, reactive, ref, watch, toValue, type MaybeRefOrGetter } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'pointerdown']

export function useIdleTimeout(enabled: MaybeRefOrGetter<boolean>) {
  const auth = useAuthStore()
  const router = useRouter()

  const warning = ref(false)
  const secondsLeft = ref(0)

  let lastActivity = Date.now()
  let timer: ReturnType<typeof setInterval> | undefined
  let listening = false

  const warnMs = Number(import.meta.env.VITE_IDLE_WARN_MS) || 4 * 60 * 1_000
  const logoutMs = Number(import.meta.env.VITE_IDLE_LOGOUT_MS) || 5 * 60 * 1_000

  const onActivity = () => {
    if (warning.value) return
    lastActivity = Date.now()
  }

  function stop() {
    if (timer) clearInterval(timer)
    timer = undefined
    warning.value = false
    secondsLeft.value = 0

    if (listening) {
      for (const event of ACTIVITY_EVENTS) window.removeEventListener(event, onActivity)
      listening = false
    }
  }

  function start() {
    stop()
    lastActivity = Date.now()
    listening = true
    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, onActivity, { passive: true })
    }
    timer = setInterval(tick, 1_000)
  }

  function tick() {
    const idle = Date.now() - lastActivity

    if (idle >= logoutMs) {
      void logoutNow()
      return
    }

    if (idle >= warnMs) {
      warning.value = true
      secondsLeft.value = Math.max(1, Math.ceil((logoutMs - idle) / 1_000))
    } else if (warning.value) {
      warning.value = false
    }
  }

  function stay() {
    lastActivity = Date.now()
    warning.value = false
  }

  async function logoutNow() {
    stop()
    try {
      await auth.logout()
    } finally {
      await router.push({ name: 'login', query: { reason: 'idle' } })
    }
  }

  watch(
    () => toValue(enabled),
    (active) => {
      if (active) start()
      else stop()
    },
    { immediate: true },
  )

  onUnmounted(stop)

  return reactive({
    warning,
    secondsLeft,
    stay,
    logoutNow,
  })
}
