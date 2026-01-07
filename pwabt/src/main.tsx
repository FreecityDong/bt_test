import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

registerSW({
  immediate: true,
  onRegisteredSW(swUrl: string, registration: ServiceWorkerRegistration | undefined) {
    console.log('Service Worker 注册成功', swUrl, registration)
  },
  onRegisterError(error: Error) {
    console.error('Service Worker 注册失败', error)
  },
})
