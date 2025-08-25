// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your Firebase configuration (from Firebase console)
const firebaseConfig = {
    apiKey: "AIzaSyBIpIr4CAQUJ2KgJu0c7Wktsk76lHoEn2k",
    authDomain: "librarymanager-7ff67.firebaseapp.com",
    projectId: "librarymanager-7ff67",
    storageBucket: "librarymanager-7ff67.firebasestorage.app",
    messagingSenderId: "143578076892",
    appId: "1:143578076892:web:10f1a8a1b6d957f875c619",
    measurementId: "G-8F68SW0V3R"
  };

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export auth & firestore
export const auth = getAuth(app);
export const db = getFirestore(app);
