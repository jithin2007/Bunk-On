import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

const root = createRoot(document.getElementById('root')!)
const hot = (window as any).claude?.hot
const start = (s: any) => root.render(<App restored={s?.data ? s : undefined} />)
// In the native app, restore saved numbers if the web view's own storage was cleared.
async function restore() {
  if (!Capacitor.isNativePlatform() || localStorage.getItem('bunkon:v2')) return
  const { value } = await Preferences.get({ key: 'bunkon:v2' })
  if (value) localStorage.setItem('bunkon:v2', value)
}

if (hot?.ready) hot.ready(start)
else restore().catch(() => {}).finally(() => start(hot?.data))

// Offline + installable when self-hosted.
if (__PWA__ && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {})
