// ============================================
// Apple sign-in (Firebase OAuth, provider "apple.com") + shared profile helper
// Used by login.html and signup.html (they load Firebase through the page import map).
// Apple is NOT faked: if the provider is not enabled in Firebase Console the user sees a clear setup message.
// ============================================
import { OAuthProvider, signInWithPopup, signInWithRedirect } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, Timestamp } from 'firebase/firestore';

export function appleProvider() {
  const p = new OAuthProvider('apple.com');
  p.addScope('email'); p.addScope('name');
  return p;
}

// Creates users/{uid} exactly like the Google flow (role customer, status active) – never touches role/status of existing users.
export async function ensureUserProfile(db, user, extra = {}) {
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  const display = user.displayName || extra.name || '';
  if (!snap.exists()) {
    await setDoc(ref, {
      uid: user.uid, email: user.email || '', name: display || user.email?.split('@')[0] || 'User',
      firstName: display.split(' ')[0] || '', lastName: display.split(' ').slice(1).join(' ') || '',
      phone: user.phoneNumber || '', role: 'customer', status: 'active', profileComplete: false,
      authProvider: extra.provider || 'password', createdAt: Timestamp.now(), updatedAt: Timestamp.now()
    });
  } else {
    const d = snap.data();
    await updateDoc(ref, { name: display || d.name || user.email?.split('@')[0] || 'User', email: user.email || d.email || '', updatedAt: Timestamp.now() });
  }
}

export const APPLE_SETUP_MSG = 'Apple sign-in is not set up yet. The site owner must enable the Apple provider in Firebase Console (Authentication → Sign-in method → Apple).';

export async function signInWithApple(auth, db) {
  const provider = appleProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    await ensureUserProfile(db, result.user, { provider: 'apple.com' });
    return { ok: true, user: result.user };
  } catch (error) {
    const c = error.code || '';
    if (c === 'auth/popup-blocked' || c === 'auth/operation-not-supported-in-this-environment' || c === 'auth/cancelled-popup-request') {
      await signInWithRedirect(auth, provider); return { ok: false, redirecting: true };
    }
    if (c === 'auth/operation-not-allowed' || c === 'auth/configuration-not-found' || c === 'auth/invalid-oauth-client-id' || c === 'auth/invalid-oauth-provider') return { ok: false, message: APPLE_SETUP_MSG };
    if (c === 'auth/popup-closed-by-user') return { ok: false, silent: true, message: 'Apple sign-in was closed.' };
    if (c === 'auth/unauthorized-domain') return { ok: false, message: 'This website domain is not authorized in Firebase Authentication.' };
    if (c === 'auth/account-exists-with-different-credential') return { ok: false, message: 'An account already exists with this email using a different sign-in method. Please use that method.' };
    if (c === 'auth/network-request-failed') return { ok: false, message: 'Network error. Please check your connection.' };
    return { ok: false, message: 'Apple sign-in failed. Please try again.' };
  }
}
