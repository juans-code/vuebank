import axios, { type AxiosError } from 'axios'
import { ApiError } from './api-error'

const baseURL = import.meta.env.VITE_EXCHANGE_API_URL || 'https://open.er-api.com/v6'

export const exchangeHttp = axios.create({
  baseURL,
  timeout: 8_000,
})

exchangeHttp.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    if (!error.response) {
      throw new ApiError('Sin conexión con el servicio de tipo de cambio.', 0, 'NETWORK')
    }

    const status = error.response.status
    if (status >= 500) {
      throw new ApiError('El servicio de tipo de cambio no está disponible.', status, 'EXCHANGE_DOWN')
    }

    throw new ApiError(
      error.response.data?.message ?? 'No pudimos obtener el tipo de cambio.',
      status,
      'EXCHANGE_ERROR',
    )
  },
)

export interface ExchangeRateResponse {
  result: string
  base_code: string
  rates: Record<string, number>
  time_last_update_utc: string
}

export async function fetchUsdRate(): Promise<ExchangeRateResponse> {
  const { data } = await exchangeHttp.get<ExchangeRateResponse>('/latest/USD')

  if (data.result !== 'success' || typeof data.rates?.PEN !== 'number') {
    throw new ApiError('La respuesta del tipo de cambio no tiene el formato esperado.', 200, 'BAD_RESPONSE')
  }

  return data
}
