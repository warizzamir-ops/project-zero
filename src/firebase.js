import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCZ7of92p_KgA5bZqvcXdJp24ltCXnUTO0",
  authDomain: "project-zero-1d218.firebaseapp.com",
  projectId: "project-zero-1d218",
  storageBucket: "project-zero-1d218.firebasestorage.app",
  messagingSenderId: "1075044703771",
  appId: "1:1075044703771:web:7323bb61f2010282fce2be"
};


const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

export const connectAnonymously = () => {
  return signInAnonymously(auth);
};

export { onAuthStateChanged };