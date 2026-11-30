# Story Forge

A quiet place to keep, shape and organize your stories.

Story Forge is a web app for writers of novels, short stories, scripts, poems and other narrative work. It is meant for writers of every age and skill level, with gentle guidance for newer writers on how a story flows from beginning to end.

## What you can do

- **Get coaching from a writing professor.** On any part, ask for feedback, get unstuck when you don't know what happens next, or ask a question about your draft. The professor (powered by Claude) points out what's working and asks questions. It never writes the story for you.
- **Keep a library of stories.** Give each one a title, a form (novel, script, short story and so on), a one-line summary and tags.
- **Track where each story stands,** from *Idea* through *Outlining*, *Drafting*, *Revising* and *Finished*.
- **Search and filter** your library by words, form or stage.
- **Break a story into parts** (chapters, scenes or sections), write in each one, and reorder them.
- **See your story's shape.** A five-step guide (Opening, Something changes, Rising trouble, Turning point, Resolution) shows which steps your parts cover and suggests what to write next.
- **Your own account.** Sign up, log in, and your stories are saved to your account so they follow you to any computer.
- **Back up and restore** all your stories as a single file.

## Plans

- **Free:** everything, plus 5 sessions with the writing professor.
- **Pro ($5/month, through Stripe):** unlimited sessions with the writing professor.

## Putting it online

See **[SETUP.md](SETUP.md)** for step-by-step setup with Vercel, Neon, Anthropic and Stripe.

## How the code is organized

```
index.html        The page itself: header, main area, footer
styles.css        All the colors, fonts and layout
app.js            Everything in the browser: homepage, log in, library, stories, parts,
                  the story-shape guide and the writing-professor panel
api/              The server (Vercel functions)
  _lib.js         Shared helpers: passwords, login sessions, replies
  _db.js          Every database query (Neon Postgres)
  _stripe.js      A tiny Stripe helper
  signup.js, login.js, logout.js, me.js   Accounts
  stories.js      Loads and saves each account's stories
  coach.js        The writing professor (calls Claude)
  checkout.js, confirm.js                 Upgrading to Pro with Stripe
package.json      The one package the server needs (the Neon driver)
SETUP.md          How to put it online
```

The browser side is plain HTML, CSS and JavaScript with no framework and no build step.

## How it works, briefly

- **Accounts:** passwords are hashed with scrypt and never stored as typed. Logins use a signed, HttpOnly cookie that lasts 30 days.
- **Stories:** each account's library is saved as one JSON document in the `users` table. Stories saved in a browser before accounts existed move into the account the first time you log in there.
- **Writing professor:** the server sends Claude the current part, the story's summary and an outline, with instructions to coach rather than write. The API key stays on the server.
- **Payments:** Stripe Checkout handles the card. When the writer returns, the server asks Stripe directly whether that checkout was paid before switching the account to Pro.
- **Demo account:** set `DEMO_EMAIL` and `DEMO_PASSWORD`, and the app creates that account with Pro access when it starts.

## Ideas for what comes next

- Characters, places and notes attached to each story
- Other story shapes, such as the three-act structure or the hero's journey
- Writing goals and streaks
- Exporting a story as a document
- Handling Pro cancellations automatically with a Stripe webhook

## License

None yet. Without one, the code is "all rights reserved" by default.
