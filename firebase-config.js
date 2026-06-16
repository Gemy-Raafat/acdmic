import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAwqeJXtCc22T5kcycvEk9aGh4ywUSfHXM",
  authDomain: "code-a9079.firebaseapp.com",
  projectId: "code-a9079",
  storageBucket: "code-a9079.firebasestorage.app",
  messagingSenderId: "1008468321001",
  appId: "1:1008468321001:web:5036efa937b62faf96c678"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);