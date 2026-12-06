
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDOC-X2Db12u2taI8X47D-uZjTzJegdvCk",
  authDomain: "gameroom-231e7.firebaseapp.com",
  projectId: "gameroom-231e7",
  storageBucket: "gameroom-231e7.firebasestorage.app",
  messagingSenderId: "849290321987",
  appId: "1:849290321987:web:b649d9b4866cdbbc01b4f6"

};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
