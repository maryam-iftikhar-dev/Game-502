# 502 — React Native / Expo

A single-player mobile card game: **You vs a randomly-playing bot**. The interface uses a custom burgundy table, blue card-edge glow, a compact score display, and a playable hand.

## Team
Maryam Iftikhar 23I 3046
Ayesha Gohar 23I 3030
## Run it

1. Install Node.js (LTS) and Expo Go on your phone.
2. Extract this ZIP and open a terminal in the project folder.
3. Run:

   ```bash
   npm install
   npx expo start
   ```

4. Scan the QR code with Expo Go, or run `npm run android` with an Android emulator/device configured.

The requested `package.json` is in the project root.

## Save scores to Firebase

1. In the [Firebase Console](https://console.firebase.google.com/), open or create a project and register a **Web** app in **Project settings**. Copy the `apiKey`, `authDomain`, `projectId`, and `appId` from the Firebase SDK configuration into the matching variables in a new `.env.local` file. Use [.env.example](.env.example) as the template.
2. In **Authentication → Sign-in method**, enable **Anonymous** sign-in.
3. Create the default **Cloud Firestore** database in production mode. In **Firestore Database → Rules**, publish the rules in [firestore.rules](firestore.rules). If the project already has Firestore rules, add the `scores` match block to those rules and keep any existing rules you need.
4. Restart Expo with `npx expo start --clear`. Play until **GAME RESULT** and look for **Score saved**. Open **Firestore Database → Data → scores** to verify a document containing `playerName`, `score`, and the anonymous `playerId`.

Each completed match saves the human player's cumulative score. If a save fails, use **Retry save** on the result screen. A retry uses the same document ID. Games can still be played with no Firebase configuration.

Open **Leaderboard** from the welcome screen or the game result to see saved match scores, lowest first. Players can see the names and scores submitted by other players. If you published the rules before the leaderboard was added, publish the updated [firestore.rules](firestore.rules) to enable leaderboard queries.

## Included

- One human player and one bot.
- Random legal bot moves.
- 52-card deck, 7 cards dealt to each player.
- On a normal turn, match suit or rank, or draw one card and end your turn.
- Jack wild with player-selected suit or rank.
- 7♥ instant round end.
- 2 draw stacking; A♠ draw-five stacking.
- 8 skip and 8 counter.
- Round scoring, 502 elimination, next round and restart.
- Rules modal and responsive card-hand layout.

## Explicit implementation assumptions

The supplied rules do not specify every setup and edge-case detail. This build uses these transparent defaults:

1. **Two participants:** one human and one bot, because the requested mode is single-player.
2. **Deal size:** 7 cards each; a standard 52-card deck without jokers.
3. **Starting discard:** special cards are returned to the deck until a normal card is revealed, so the opening move does not trigger an unresolved special effect.
4. **Deck exhaustion:** the discard pile is reshuffled except for its top card. If no cards remain to draw, the player draws as many as are available.
5. **Jack demand:** the player can demand a suit or rank. The bot chooses randomly among its legal moves and makes a simple hand-based Jack choice.
6. **Draw stacking:** 2 counters 2; A♠ counters A♠. These chains are separate and cannot counter one another.
7. **8 counter:** an 8 played in response to an 8 skip cancels the skip and gives the countering player another turn.
8. **Round winner:** emptying a hand scores zero for that player. On a 7♥ finish, every player's remaining hand is scored, including the player who played 7♥.
9. **Both players at 502+:** the lower total survives; an exact tie is resolved in favour of the human player. The supplied rule says the lower score survives but does not define an exact tie.
10. **Player order:** the lowest score is intended to start the next round. With only two participants, the human starts if scores are equal.

## Project structure

```text
502-card-game/
├── App.js
├── app.json
├── package.json
└── src/
    ├── components/
    │   └── Card.js
    ├── game/
    │   └── gameLogic.js
    └── styles.js
```

## Important note

This is a complete starter implementation of the described two-player rules, but it has not been run on your specific Android/iOS device in this environment. Before submission, run it with Expo and test special-card chains, 7♥ scoring, both-player elimination, and repeated rounds on the target device.
