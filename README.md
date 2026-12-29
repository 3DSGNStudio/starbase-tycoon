# Starbase Tycoon, playtest version

A fan-made pixel-art game about running a rocket company. It is plain HTML, CSS and JavaScript with nothing to build or install, so any static web host can serve it. It is not connected to SpaceX or NASA.

**Play it: https://3dsgnstudio.github.io/starbase-tycoon/**

## Where it lives

GitHub Pages serves the files on the **main** branch of this repository. When a file changes there, the page updates itself after a minute or two. The setting is under **Settings, Pages**: *Deploy from a branch*, **main**, **/ (root)**.

Send friends the message in `PLAYTEST.md`.

The page asks search engines not to list it, but it has no password. Anyone with the link can play, and anyone can see the repository.

Any other static host works too, as long as it serves the folder over https. The home screen version needs https.

## Leaderboard and feedback

Both go to a small online service on Cloudflare's free plan, called `starbase-scores`, with a D1 database called `starbase-tycoon`. The code is in the `server` folder.

- **Players** pick a nickname and tap *Post my score* once. After that the game sends new bests by itself, at most every five minutes.
- **The owner** can tap anyone on the board to remove them, and has a **Feedback inbox** in the menu. The game knows the owner by the player ID stored in the `owners` table.
- **Feedback** arrives in that inbox when a tester taps *Send it to the developer*. They can also share or copy the report instead.
- **What is stored:** nickname, three best scores, the date of the last score, and the feedback people send. Each player's secret key is stored only as a fingerprint. Internet addresses are not stored.
- **Cheating:** impossible scores are ignored and posting is limited, but the game runs on the player's phone, so a determined cheat can still send a made-up score.

`settings.js` holds the address of the service. If it is empty, scores stay on each phone and testers share or copy their reports.

## Look into a bug

Every report lists the version, phone, page, game date, recent news and any errors. If the tester left *Include my game* on, the report ends with a save code.

From the inbox, tap **Open their game** to see exactly what they saw. For a report sent some other way, open **Menu, Settings, Load a backup** and paste the *whole* report. Afterwards, *Go back to the game before the last backup* returns your own game. Nothing in a tester's game counts towards your scores.

## Update the game

Replace every file with the new set in one commit, `sw.js` included. Do not mix old and new files, but keep your own `settings.js` if you filled it in. Players see *A new version is ready* and update from the menu. Saves carry over.

`settings.js` can be changed on its own at any time. If you edit any other file by hand, also change `VERSION` at the top of `sw.js`. Otherwise phones keep showing their stored copy.

## What is in here

- `index.html`, `style.css` and the `.js` files: the game
- `settings.js`: where feedback goes. You rarely need to change it
- `sw.js`, `manifest.json`, `icon-*.png`: the home screen version and playing offline
- `server`: the code of the online leaderboard and feedback inbox. It runs on Cloudflare, not here
- `PLAYTEST.md`: a message to send to friends

The lettering comes from Google Fonts the first time and is stored after that. Without it the game still works, in plainer letters.
