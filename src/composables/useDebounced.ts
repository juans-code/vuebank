import { ref, watch, type Ref } from 'vue'

/** Devuelve una copia de `source` que cambia cuando la persona deja de teclear. */
export function useDebounced<T>(source: Ref<T>, ms = 350) {
  const value = ref(source.value) as Ref<T>
  let timer: ReturnType<typeof setTimeout> | undefined

  watch(source, (next) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      value.value = next
    }, ms)
  })

  return value
}
