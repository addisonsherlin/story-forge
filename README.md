# Story Forge

A quiet place to keep, shape and organize your stories.

Story Forge is a web app for writers of novels, short stories, scripts, poems and other narrative work. It is meant for writers of every age and skill level, with gentle guidance for newer writers on how a story flows from beginning to end.

## What you can do today

- **Keep a library of stories.** Give each one a title, a form (novel, script, short story and so on), a one-line summary and tags.
- **Track where each story stands,** from *Idea* through *Outlining*, *Drafting*, *Revising* and *Finished*.
- **Search and filter** your library by words, form or stage.
- **Break a story into parts** (chapters, scenes or sections), write in each one, and reorder them.
- **See your story's shape.** A five-step guide (Opening, Something changes, Rising trouble, Turning point, Resolution) shows which steps your parts cover and suggests what to write next.
- **Back up and restore** all your stories as a single file.

## Trying it on your computer

There is nothing to install.

1. On this GitHub page, click the green **Code** button, then **Download ZIP**.
2. Unzip the folder.
3. Double-click `index.html`. It opens in your web browser and you can start writing.

Your stories are saved inside that browser on that computer. They won't appear on another device or browser, so use **Back up** now and then to keep a copy.

## Putting it online (free, with GitHub Pages)

Once this code is on the `main` branch, you can give it a public web address:

1. In this repository, open **Settings**, then **Pages** in the left sidebar.
2. Under **Build and deployment**, set **Source** to *Deploy from a branch*.
3. Choose the `main` branch and the `/ (root)` folder, then click **Save**.
4. After a minute or two, the page shows your site's address, something like `https://addisonsherlin.github.io/story-forge/`.

Each visitor's stories stay private in their own browser. Nothing is sent to a server.

## How the code is organized

```
index.html       The page itself: header, main area, footer
css/styles.css   All the colors, fonts and layout
js/app.js        Everything the app does: saving, the library, stories, parts and the story-shape guide
README.md        This file
.gitignore       Tells Git which files to leave out (system clutter, editor settings)
```

It is plain HTML, CSS and JavaScript, with no frameworks and no build step, so every file can be read and edited directly.

## Ideas for what comes next

- Accounts, so stories follow a writer across devices (this needs a server and a database)
- Characters, places and notes attached to each story
- Other story shapes, such as the three-act structure or the hero's journey
- Writing goals and streaks
- Exporting a story as a document

## Decisions made for this first version

These were reasonable starting choices, and all of them can change:

- **Plain HTML, CSS and JavaScript** rather than a framework such as React, so the project is easy to open, read and host for free.
- **Saving in the browser** (localStorage) rather than on a server, so there are no accounts or hosting costs yet.
- **A five-step story shape** as the guide for newer writers, because it fits most forms without needing special vocabulary.
- **No license yet.** Without one, the code is "all rights reserved" by default. Add a license if you'd like others to reuse it.
