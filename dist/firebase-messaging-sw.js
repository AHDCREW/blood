/* eslint-disable no-restricted-globals */
// Firebase Cloud Messaging service worker.
// Copy your Firebase config here (from .env VITE_* vars) or inject at build time.
// Until then, in-app FCM token registration still works; background messages need this SW configured.
importScripts('https://www.gstatic.com/firebasejs/10.14.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.14.0/firebase-messaging-compat.js')

const firebaseConfig = typeof self.__FIREBASE_CONFIG__ !== 'undefined' ? self.__FIREBASE_CONFIG__ : {}
if (firebaseConfig.apiKey) {
  try {
    firebase.initializeApp(firebaseConfig)
    const messaging = firebase.messaging()
    messaging.onBackgroundMessage((payload) => {
      const title = payload.notification?.title ?? 'Blood SOS'
      const options = { body: payload.notification?.body ?? '', icon: '/favicon.svg', data: payload.data || {} }
      self.registration.showNotification(title, options)
    })
  } catch (e) {
    console.warn('FCM SW init error', e)
  }
}
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const data = event.notification.data || {}
  const url = data.requestId ? '/alert/' + data.requestId : '/dashboard'
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      if (clientList[0]) {
        clientList[0].navigate(url)
        clientList[0].focus()
      } else if (clients.openWindow) {
        clients.openWindow(self.location.origin + url)
      }
    })
  )
})
