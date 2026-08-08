'use client'

function redirectExpiredSession() {
  if (typeof window === 'undefined' || window.location.pathname === '/login') return
  window.location.replace('/login?notice=session-expired')
}

export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const response = await fetch(input, { ...init, credentials: init.credentials ?? 'include' })
  if (response.status === 401) redirectExpiredSession()
  return response
}

export function uploadFileWithProgress<T>(url: string, file: File, onProgress: (progress: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const formData = new FormData()
    formData.append('file', file)
    xhr.open('POST', url)
    xhr.withCredentials = true
    xhr.responseType = 'json'
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onerror = () => reject(new Error(navigator.onLine ? 'The upload could not be completed.' : 'You’re offline. Reconnect and try the upload again.'))
    xhr.onabort = () => reject(new DOMException('Upload cancelled.', 'AbortError'))
    xhr.onload = () => {
      const data = xhr.response || {}
      if (xhr.status === 401) {
        redirectExpiredSession()
        reject(new Error('Your session expired.'))
        return
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(data.error || 'The upload could not be completed.'))
        return
      }
      onProgress(100)
      resolve(data as T)
    }
    onProgress(0)
    xhr.send(formData)
  })
}
