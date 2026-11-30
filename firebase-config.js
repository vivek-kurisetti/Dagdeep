// Google sign-in (Firebase). This web config is not a secret: access to data is
// protected by Firestore security rules (each user can only read/write users/{their uid}).
window.DAGDEEP_FIREBASE = {
  apiKey: "AIzaSyCj_OxdlWqaH1X3f6SwfThKU8SMid0YeYU",
  authDomain: "dagdeep.firebaseapp.com",
  projectId: "dagdeep",
  storageBucket: "dagdeep.firebasestorage.app",
  messagingSenderId: "680277238254",
  appId: "1:680277238254:web:da0e83f1af4910e77f6eff"
};
// Optional AI grading for "Explain it" daily problems. Leave empty to use the keyword check only.
// After deploying functions/ (see functions/README.md), set this to the function's URL, e.g.
// "https://asia-south1-dagdeep.cloudfunctions.net/grade"
window.DAGDEEP_GRADER_URL = "";
