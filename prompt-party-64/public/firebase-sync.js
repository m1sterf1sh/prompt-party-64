import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";
import {
  getDatabase,
  ref,
  set,
  update,
  onValue,
  get,
  onDisconnect
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-database.js";

// Paste your own values from Firebase Console -> Project Settings
const firebaseConfig = {
  apiKey: "AIzaSyBpOpKCwzolEm-TedT69Ah2MyvWMTKhVKk",
  authDomain: "prompt-party-64.firebaseapp.com",
  databaseURL: "https://prompt-party-64-default-rtdb.firebaseio.com",
  projectId: "prompt-party-64",
  storageBucket: "prompt-party-64.firebasestorage.app",
  messagingSenderId: "468449016683",
  appId: "1:468449016683:web:74a08f5b79831cfbc1ea2e",
  measurementId: "G-PHVDDBH5TW"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export function createRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 4 }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join("");
}

// Host creates a new room
export async function createRoom(mode = "painter", maxRounds = 5) {
  const code = createRoomCode();
  await set(ref(db, `rooms/${code}`), {
    mode,
    phase: "lobby", // lobby | painter_prompt | reveal | prompt_entry | generating | voting | results | game_over
    round: 1,
    maxRounds,
    painterId: null,
    targetPrompt: null,
    targetImageUrl: null,
    winnerId: null,
    players: {},
    submissions: {},
    createdAt: Date.now()
  });
  return code;
}

// Player joins an existing room
export async function joinRoom(code, playerId, name) {
  const upperCode = code.toUpperCase().trim();
  const snap = await get(ref(db, `rooms/${upperCode}`));
  if (!snap.exists()) throw new Error("Room not found");

  const playerRef = ref(db, `rooms/${upperCode}/players/${playerId}`);
  await set(playerRef, {
    name: name.trim().slice(0, 14),
    score: 0,
    connected: true,
    joinedAt: Date.now()
  });
  onDisconnect(playerRef).update({ connected: false });
  return upperCode;
}

// Both Host TV and Phones subscribe to live state
export function watchRoom(code, callback) {
  return onValue(ref(db, `rooms/${code}`), (snap) => {
    callback(snap.exists() ? snap.val() : null);
  });
}

// Submit a player's prompt & generated image
export async function submitPrompt(code, round, playerId, prompt, imageUrl) {
  await set(ref(db, `rooms/${code}/submissions/r${round}/${playerId}`), {
    prompt,
    imageUrl,
    submittedAt: Date.now()
  });
}

// Host advances phase / updates state
export async function updateRoom(code, patch) {
  await update(ref(db, `rooms/${code}`), patch);
}

// Award point (e.g., Painter Mode sole-voter pick)
export async function awardPoint(code, playerId, currentScore) {
  await update(ref(db, `rooms/${code}/players/${playerId}`), {
    score: (currentScore || 0) + 1
  });
}
