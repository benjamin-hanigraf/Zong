import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

// Keep installed PWAs current: check for a new service worker on launch, on every return to the
// foreground and hourly; when a new one takes over, reload so the new bundle is what's running.
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller
  const startedAt = Date.now()
  let reloading = false
  const reload = () => {
    if (reloading) return
    reloading = true
    try { localStorage.setItem('zong:updated', '1') } catch { }   // the app says "Updated" once it has reloaded
    location.reload()
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return                       // first install, nothing stale to replace
    // Right after launch nothing is in progress, so reload now; otherwise wait until the app is backgrounded
    // so a live metronome / piano / edit isn't interrupted.
    if (document.hidden || Date.now() - startedAt < 15000) reload()
    else document.addEventListener('visibilitychange', () => { if (document.hidden) reload() })
  })
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      const check = () => reg.update().catch(() => { })
      document.addEventListener('visibilitychange', () => { if (!document.hidden) check() })
      setInterval(check, 60 * 60 * 1000)
    })
  })
}
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>)
