// firebaseConfig.ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyArEuV5VsyDnRd17Y7DDz5-m9TCBuIibvI",
  authDomain: "nira-5adae.firebaseapp.com",
  projectId: "nira-5adae",
  storageBucket: "nira-5adae.firebasestorage.app",
  messagingSenderId: "469044744936",
  appId: "1:469044744936:web:d5933340b9a3d4a338ef5d",
  measurementId: "G-7K5HZT8M8C"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);