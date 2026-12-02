// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDg-cU12hZJp0xm7U01ynV3-iG2TwRbmb8",
  authDomain: "bdaysynch.firebaseapp.com",
  projectId: "bdaysynch",
  storageBucket: "bdaysynch.firebasestorage.app",
  messagingSenderId: "190244267204",
  appId: "1:190244267204:web:9dc4933505427a0efe1591",
  measurementId: "G-JHJPP9XD99"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
