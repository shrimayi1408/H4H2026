// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { readFileSync } from "node:fs";
import { initializeApp as initializeAdminApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries'

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBZENYRBfU22kzoaRJxsARhhRBDFgWG7_k",
  authDomain: "friendzone-417c2.firebaseapp.com",
  projectId: "friendzone-417c2",
  storageBucket: "friendzone-417c2.firebasestorage.app",
  messagingSenderId: "31728952873",
  appId: "1:31728952873:web:850ee1f7b358e30739de38"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Firestore uses the Admin SDK: the server authenticates with a service account,
// so Firestore security rules do not apply to it
const serviceAccount = JSON.parse(
  readFileSync(new URL("./serviceAccountKey.json", import.meta.url))
);
export const db = getFirestore(initializeAdminApp({ credential: cert(serviceAccount) }));

// Auth still uses the client SDK (used by authController.js)
export const auth = getAuth(app);