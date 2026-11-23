// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAZXJxl_l4plLup_B72sNS0OX1MZPRgHB0",
  authDomain: "husigikasiten.firebaseapp.com",
  projectId: "husigikasiten",
  storageBucket: "husigikasiten.firebasestorage.app",
  messagingSenderId: "616264396871",
  appId: "1:616264396871:web:34a8b93f6a63a3e9598162"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);