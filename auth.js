import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { auth } from './firebase'

function formatSession(firebaseUser) {
  if (!firebaseUser) return null
  const fallbackName = firebaseUser.email?.split('@')[0] || 'User'
  return {
    userId: firebaseUser.uid,
    name: firebaseUser.displayName || fallbackName,
    email: firebaseUser.email || '',
  }
}

export function getCurrentSession() {
  return formatSession(auth.currentUser)
}

export function subscribeToAuth(callback) {
  return onAuthStateChanged(auth, firebaseUser => {
    callback(formatSession(firebaseUser))
  })
}

export async function signUpUser({ name, email, password }) {
  const cleanName = (name || '').trim()
  const cleanEmail = (email || '').trim().toLowerCase()

  const credential = await createUserWithEmailAndPassword(
    auth,
    cleanEmail,
    password
  )

  if (cleanName) {
    await updateProfile(credential.user, { displayName: cleanName })
    await credential.user.reload()
  }

  return formatSession(auth.currentUser || credential.user)
}

export async function loginUser({ email, password }) {
  const cleanEmail = (email || '').trim().toLowerCase()
  const credential = await signInWithEmailAndPassword(
    auth,
    cleanEmail,
    password
  )
  return formatSession(credential.user)
}

export async function logoutUser() {
  await signOut(auth)
}