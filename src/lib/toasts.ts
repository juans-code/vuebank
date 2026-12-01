import { reactive } from 'vue'

export interface Toast {
  id: number
  text: string
  type: 'ok' | 'error' | 'info'
}

export const toasts = reactive<Toast[]>([])
let nextId = 1

export function toast(text: string, type: Toast['type'] = 'ok') {
  const id = nextId++
  toasts.push({ id, text, type })

  window.setTimeout(() => {
    const index = toasts.findIndex((item) => item.id === id)
    if (index >= 0) toasts.splice(index, 1)
  }, 4500)
}

export function dismissToast(id: number) {
  const index = toasts.findIndex((item) => item.id === id)
  if (index >= 0) toasts.splice(index, 1)
}
