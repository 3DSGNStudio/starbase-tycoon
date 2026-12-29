# Starbase Tycoon, playtest version

A fan-made pixel-art game about running a rocket company. It is plain HTML, CSS and JavaScript with nothing to build or install, so any static web host can serve it. It is not connected to SpaceX or NASA.

**Play it: https://3dsgnstudio.github.io/starbase-tycoon/**

## Where it lives

GitHub Pages serves the files on the **main** branch of this repository. When a file changes there, the page updates itself after a minute or two. The setting is under **Settings, Pages**: *Deploy from a branch*, **main**, **/ (root)**.

Send friends the message in `PLAYTEST.md`.

The page asks search engines not to list it, but it has no password. Anyone with the link can play, and anyone can see the repository.

Any other static host works too, as long as it serves the folder over https. The home screen version needs https.

## How feedback reaches you

Testers tap the speech bubble in the game, write a note, and pick how to send it:

| Way | Set up | What the tester needs |
|---|---|---|
| Share or copy | None | Any messaging app |
| GitHub issue | None on a `github.io` address | A free GitHub account |
| Online form | Paste a link into `settings.js` | Nothing |
| Email | Put an address in `settings.js` | An email app |

GitHub issues all land in the **Issues** tab of the repository, which makes a handy to-do list. They are public, so ask friends to leave out anything private.

**To use a Google Form:** make a form with one *Paragraph* question. Choose **Get pre-filled link**, type `TEXT` as the answer, and copy the link. Paste it into `FORM` in `settings.js`, with `TEXT` changed to `{text}`. Answers then collect in the form's own list or a spreadsheet.

## Look into a bug

Every report lists the version, phone, page, game date, recent news and any errors. If the tester left *Include my game* on, the report ends with a save code.

To see exactly what they saw, open the game, go to **Menu, Settings, Load a backup**, and paste the *whole* report. Afterwards, *Go back to the game before the last backup* returns your own game. Issues opened with the GitHub button start without the save code, because links cannot hold that much text. The tester can add it with *Copy it*.

## Update the game

Replace every file with the new set in one commit, `sw.js` included. Do not mix old and new files, but keep your own `settings.js` if you filled it in. Players see *A new version is ready* and update from the menu. Saves carry over.

`settings.js` can be changed on its own at any time. If you edit any other file by hand, also change `VERSION` at the top of `sw.js`. Otherwise phones keep showing their stored copy.

## What is in here

- `index.html`, `style.css` and the `.js` files: the game
- `settings.js`: where feedback goes. This is the only file you need to edit
- `sw.js`, `manifest.json`, `icon-*.png`: the home screen version and playing offline
- `PLAYTEST.md`: a message to send to friends

The lettering comes from Google Fonts the first time and is stored after that. Without it the game still works, in plainer letters.
