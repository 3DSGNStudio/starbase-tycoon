// Where scores and playtest feedback go.
// SERVER: the online leaderboard and feedback inbox (the code is in the server folder). Without it, scores stay on each phone and testers share or copy their reports instead.
export const SERVER = 'https://starbase-scores.3dsgnstudio.workers.dev';
// Extra ways to send feedback. All optional.
// FORM: the address of an online form, with {text} where the report should go. EMAIL: anyone who opens the game can read it, so leave it empty if you mind that.
export const FORM = '';
export const EMAIL = '';
// REPO: 'your-name/your-repo' adds a "GitHub issue" button, but only when SERVER is empty.
export const REPO = '';
