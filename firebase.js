import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyABMl5qwj9iTOZL7WS4h1-cK41N1s5wr8s',
  authDomain: 'cloud-todo-app-54e9a.firebaseapp.com',
  projectId: 'cloud-todo-app-54e9a',
  storageBucket: 'cloud-todo-app-54e9a.firebasestorage.app',
  messagingSenderId: '697005817362',
  appId: '1:697005817362:web:33a497ca2b71fcb3c522cb',
  measurementId: 'G-8SM4PNL4H9',
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)