// Securing the Digital World – configuration.
// Uses the Encrypt & Ambush Firebase project (one project for everything).
export const firebaseConfig = {
  apiKey: 'AIzaSyAadx2r8-I78ovkMZfhhSxhWeXtw-nIoCk',
  authDomain: 'encrypt-and-ambush.firebaseapp.com',
  databaseURL: 'https://encrypt-and-ambush-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'encrypt-and-ambush',
  storageBucket: 'encrypt-and-ambush.firebasestorage.app',
  messagingSenderId: '466623887943',
  appId: '1:466623887943:web:043655c8b92fc03c198f62',
};

// Primary owner (cannot be removed) – same account as Encrypt & Ambush.
export const PRIMARY_OWNER = 'RZNJbGMHzNYT6bGfl8LxgJbXnby2';

// Where teacher access requests are emailed (as in Encrypt & Ambush).
export const REQUEST_EMAIL_TO = 'chris.bucknell@outlook.com.au';

// Demo mode: add ?demo to the address (or leave apiKey empty). Everything is stored in
// this browser only and syncs between its tabs – for trying the platform safely.
export const DEMO = new URLSearchParams(location.search).has('demo') || !firebaseConfig.apiKey;

export const UNIT_NAME = 'Securing the Digital World';

// Class-code logins become Firebase email/password accounts with this made-up domain.
export const CODE_LOGIN_DOMAIN = 'students.sdw.invalid';
