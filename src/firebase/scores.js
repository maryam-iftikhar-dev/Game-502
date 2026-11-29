import { getApps, initializeApp } from 'firebase/app';
import { signInAnonymously } from 'firebase/auth';
import { collection, doc, getDocs, getFirestore, limit, orderBy, query, setDoc, startAfter } from 'firebase/firestore/lite';
import { getScoreAuth } from './auth';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const scoreSavingConfigured = Object.values(config).every(Boolean);

let auth;
let signInPromise;
const leaderboardPageSize = 25;

function getScoreApp() {
  return getApps().find(app => app.name === 'game-502-scores') ?? initializeApp(config, 'game-502-scores');
}

function scoresCollection() {
  return collection(getFirestore(getScoreApp()), 'scores');
}

async function getScorePlayer() {
  auth ??= getScoreAuth(getScoreApp());
  await auth.authStateReady();

  if (!auth.currentUser && !signInPromise) {
    signInPromise = signInAnonymously(auth).finally(() => { signInPromise = undefined; });
  }

  return auth.currentUser ?? (await signInPromise).user;
}

export function createScoreRef() {
  return doc(scoresCollection());
}

export async function saveScore(scoreRef, playerName, score) {
  const player = await getScorePlayer();
  await setDoc(scoreRef, { playerName, score, playerId: player.uid });
}

export async function getLeaderboardPage(after) {
  await getScorePlayer();
  const constraints = [orderBy('score', 'asc'), limit(leaderboardPageSize + 1)];
  if (after) constraints.push(startAfter(after));
  const { docs } = await getDocs(query(scoresCollection(), ...constraints));
  return {
    scores: docs.slice(0, leaderboardPageSize).map(snapshot => {
      const { playerName, score } = snapshot.data();
      return { id: snapshot.id, playerName, score };
    }),
    next: docs.length > leaderboardPageSize ? docs[leaderboardPageSize - 1] : null,
  };
}
