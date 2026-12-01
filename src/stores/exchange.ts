import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { fetchUsdRate } from '@/lib/exchange'
import { mensajeError } from '@/lib/errors'

const CACHE_TTL_MS = 15 * 60 * 1_000

export const useExchangeStore = defineStore('exchange', () => {
  const rate = ref<number | null>(null)
  const fetchedAt = ref<Date | null>(null)
  const apiUpdatedAt = ref<Date | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  let inflight: Promise<void> | null = null

  const buy = computed(() => (rate.value === null ? null : rate.value * 0.985))
  const sell = computed(() => (rate.value === null ? null : rate.value * 1.015))

  async function load(force = false) {
    if (
      !force &&
      rate.value !== null &&
      fetchedAt.value &&
      Date.now() - fetchedAt.value.getTime() < CACHE_TTL_MS
    ) {
      return
    }

    if (inflight) return inflight

    loading.value = true
    error.value = null

    inflight = fetchUsdRate()
      .then((data) => {
        rate.value = data.rates.PEN
        fetchedAt.value = new Date()
        const parsed = new Date(data.time_last_update_utc)
        apiUpdatedAt.value = Number.isNaN(parsed.getTime()) ? null : parsed
      })
      .catch((cause: unknown) => {
        error.value = mensajeError(cause)
      })
      .finally(() => {
        loading.value = false
        inflight = null
      })

    return inflight
  }

  return {
    rate,
    buy,
    sell,
    fetchedAt,
    apiUpdatedAt,
    loading,
    error,
    load,
  }
})
