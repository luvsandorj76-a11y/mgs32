// ⚠️ Firebase Console → Project settings → General → "Your apps" хэсгээс
// өөрийн төслийн тохиргоог хуулж, доорх утгуудыг СОЛИНО УУ.
// (README.md-д алхам алхмаар зааварчилгаа бий)

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
// Storage is intentionally not initialized here — see app.js's top-of-file note:
// it is the one Firebase product that requires the paid Blaze plan. Add it back
// with getStorage() once you are ready to upgrade (README.md explains how).

const firebaseConfig = {
  apiKey: "AIzaSyD_yrX2lrVsweUyS7ijKuJEme7fpGBl9wY",
  authDomain: "luvsan-21fe9.firebaseapp.com",
  projectId: "luvsan-21fe9",
  storageBucket: "luvsan-21fe9.firebasestorage.app",
  messagingSenderId: "387748750951",
  appId: "1:387748750951:web:e2774149caa5afccdf56c2",
  measurementId: "G-ZCHXCZLCSN"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);

setPersistence(auth, browserLocalPersistence).catch(function(){});
