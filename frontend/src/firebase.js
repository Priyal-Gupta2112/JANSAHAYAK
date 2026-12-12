import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'

const firebaseConfig = {
  apiKey: "AIzaSyAmk1m_y_JiE6r7eVfXtXevNFO5MROGEuk",
  authDomain: "jansahayak-ai-cf033.firebaseapp.com",
  projectId: "jansahayak-ai-cf033",
  storageBucket: "jansahayak-ai-cf033.firebasestorage.app",
  messagingSenderId: "1006910805236",
  appId: "1:1006910805236:web:83afd721de4f0a92233aa1",
  measurementId: "G-W7XGRGRWFG"
};

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export default app