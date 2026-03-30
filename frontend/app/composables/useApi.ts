export function useApi() {
  const config = useRuntimeConfig()
  const base = config.public.apiBase as string

  async function get<T>(path: string): Promise<T> {
    return $fetch<T>(`${base}${path}`)
  }
  async function post<T>(path: string, body: unknown): Promise<T> {
    return $fetch<T>(`${base}${path}`, { method: 'POST', body })
  }
  async function patch<T>(path: string, body: unknown): Promise<T> {
    return $fetch<T>(`${base}${path}`, { method: 'PATCH', body })
  }
  async function del<T>(path: string): Promise<T> {
    return $fetch<T>(`${base}${path}`, { method: 'DELETE' })
  }
  async function upload<T>(path: string, formData: FormData): Promise<T> {
    return $fetch<T>(`${base}${path}`, { method: 'POST', body: formData })
  }

  return { get, post, patch, del, upload }
}
