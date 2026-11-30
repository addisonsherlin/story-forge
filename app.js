/*
  Story Forge — the whole app lives in this one file for now.

  How it's organized:
    1. Constants   — story forms, statuses, and the narrative flow guide
    2. Storage     — saving and loading stories in the browser
    3. Helpers     — small tools for building the page
    4. Views       — the Library, a Story page, and the Writing page
    5. Router      — decides which view to show based on the address bar
*/
(function () {
  "use strict";

  /* ---------- 1. Constants ---------- */

  var FORMS = ["Novel", "Short story", "Script", "Poem", "Essay", "Other"];
  var STATUSES = ["Idea", "Outlining", "Drafting", "Revising", "Finished"];

  // A simple five-step shape that most stories follow. Each part of a story
  // can be marked with one of these, and the guide shows what's still missing.
  var FLOW = [
    {
      id: "opening",
      name: "Opening",
      prompt: "Who is this about, where are we, and what does an ordinary day look like for them?",
      hint: "Start with a scene that shows your main character in their everyday world, so readers feel what changes later."
    },
    {
      id: "inciting",
      name: "Something changes",
      prompt: "What event breaks the routine and sets the story moving?",
      hint: "Add the moment that knocks your character off course: a choice, a loss, a discovery or an arrival."
    },
    {
      id: "rising",
      name: "Rising trouble",
      prompt: "What gets in the way? How do the stakes grow?",
      hint: "Give your character obstacles that get harder. Each one should cost them something."
    },
    {
      id: "climax",
      name: "Turning point",
      prompt: "Where does everything come to a head? What must your character finally face?",
      hint: "Build toward one moment where the main struggle is decided. It is often the most important scene to get right."
    },
    {
      id: "resolution",
      name: "Resolution",
      prompt: "What is different now? How has your character, or their world, changed?",
      hint: "Close by showing the new normal, so the reader can feel how far the story has travelled."
    }
  ];

  /* ---------- 2. Storage ---------- */

  var STORAGE_KEY = "story-forge:v1";

  function loadStories() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var data = raw ? JSON.parse(raw) : [];
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function saveStories() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stories));
      return true;
    } catch (e) {
      toast("Couldn't save. Your browser may be blocking storage.");
      return false;
    }
  }

  var stories = loadStories();

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function findStory(id) {
    for (var i = 0; i < stories.length; i++) {
      if (stories[i].id === id) return stories[i];
    }
    return null;
  }

  function findPart(story, partId) {
    for (var i = 0; i < story.parts.length; i++) {
      if (story.parts[i].id === partId) return story.parts[i];
    }
    return null;
  }

  function touch(story) {
    story.updatedAt = new Date().toISOString();
    saveStories();
  }

  function createStory(fields) {
    var now = new Date().toISOString();
    var story = {
      id: newId(),
      title: fields.title || "Untitled story",
      form: fields.form || FORMS[0],
      status: STATUSES[0],
      logline: fields.logline || "",
      tags: fields.tags || [],
      parts: [],
      createdAt: now,
      updatedAt: now
    };
    stories.unshift(story);
    saveStories();
    return story;
  }

  /* ---------- 3. Helpers ---------- */

  var app = document.getElementById("app");

  // el("div", {class: "card"}, child1, child2...) builds an element.
  // Text is always inserted as plain text, never as HTML, so nothing a
  // writer types can break the page.
  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (value === null || value === undefined || value === false) return;
        if (key.indexOf("on") === 0) node.addEventListener(key.slice(2), value);
        else if (key === "value") node.value = value;
        else node.setAttribute(key, value === true ? "" : value);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined || child === false) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return node;
  }

  function options(list, selected) {
    return list.map(function (item) {
      return el("option", { value: item, selected: item === selected }, item);
    });
  }

  function parseTags(text) {
    return text.split(",").map(function (t) { return t.trim(); }).filter(Boolean);
  }

  function wordCount(text) {
    var words = (text || "").trim().match(/\S+/g);
    return words ? words.length : 0;
  }

  function storyWords(story) {
    return story.parts.reduce(function (sum, p) { return sum + wordCount(p.text); }, 0);
  }

  function plural(n, word, many) {
    return n.toLocaleString() + " " + (n === 1 ? word : (many || word + "s"));
  }

  function niceDate(iso) {
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  var toastTimer;
  function toast(message) {
    var old = document.querySelector(".toast");
    if (old) old.remove();
    var t = el("div", { class: "toast", role: "status" }, message);
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.remove(); }, 2600);
  }

  function show(view) {
    app.replaceChildren(view);
    window.scrollTo(0, 0);
  }

  /* ---------- 4. Views ---------- */

  // Remembers the library filters while you move around the app.
  var filters = { search: "", form: "All forms", status: "All stages" };

  function libraryView() {
    var grid = el("div", { class: "story-grid" });
    var formPanel = el("div");

    function renderGrid() {
      var q = filters.search.toLowerCase();
      var visible = stories.filter(function (s) {
        if (filters.form !== "All forms" && s.form !== filters.form) return false;
        if (filters.status !== "All stages" && s.status !== filters.status) return false;
        if (!q) return true;
        var haystack = [s.title, s.logline, s.tags.join(" ")].join(" ").toLowerCase();
        return haystack.indexOf(q) !== -1;
      });

      if (stories.length === 0) {
        grid.replaceChildren(el("div", { class: "empty", style: "grid-column: 1 / -1" },
          el("h2", null, "Every story starts somewhere"),
          el("p", { class: "muted" }, "Begin with a title and a sentence about what happens. You can shape the rest as you go."),
          el("button", { class: "btn", type: "button", onclick: openForm }, "Start your first story")
        ));
        return;
      }
      if (visible.length === 0) {
        grid.replaceChildren(el("p", { class: "muted", style: "grid-column: 1 / -1" }, "No stories match those filters."));
        return;
      }
      grid.replaceChildren.apply(grid, visible.map(storyCard));
    }

    function openForm() {
      if (formPanel.firstChild) {
        formPanel.querySelector("input").focus();
        return;
      }
      var title = el("input", { type: "text", name: "title", placeholder: "The working title", required: true });
      var form = el("select", { name: "form" }, options(FORMS, FORMS[0]));
      var logline = el("textarea", { name: "logline", rows: 2, placeholder: "In one or two sentences: who wants what, and what stands in their way?" });
      var tags = el("input", { type: "text", name: "tags", placeholder: "e.g. fantasy, school project, summer" });

      var f = el("form", { class: "card panel", onsubmit: function (e) {
          e.preventDefault();
          var story = createStory({
            title: title.value.trim(),
            form: form.value,
            logline: logline.value.trim(),
            tags: parseTags(tags.value)
          });
          location.hash = "#/story/" + story.id;
        } },
        el("h2", null, "A new story"),
        el("div", { class: "row" },
          el("label", { class: "field grow" }, el("span", null, "Title"), title),
          el("label", { class: "field" }, el("span", null, "Form"), form)
        ),
        el("label", { class: "field" }, el("span", null, "What it's about (optional)"), logline),
        el("label", { class: "field" }, el("span", null, "Tags, separated by commas (optional)"), tags),
        el("div", { class: "row" },
          el("button", { class: "btn", type: "submit" }, "Create story"),
          el("button", { class: "btn btn-quiet", type: "button", onclick: function () { formPanel.replaceChildren(); } }, "Cancel")
        )
      );
      formPanel.replaceChildren(f);
      title.focus();
    }

    var search = el("input", {
      type: "search", placeholder: "Search titles, summaries and tags", value: filters.search,
      "aria-label": "Search stories",
      oninput: function (e) { filters.search = e.target.value; renderGrid(); }
    });
    var formFilter = el("select", { "aria-label": "Filter by form",
      onchange: function (e) { filters.form = e.target.value; renderGrid(); } },
      options(["All forms"].concat(FORMS), filters.form));
    var statusFilter = el("select", { "aria-label": "Filter by stage",
      onchange: function (e) { filters.status = e.target.value; renderGrid(); } },
      options(["All stages"].concat(STATUSES), filters.status));

    renderGrid();

    return el("div", null,
      el("section", { class: "intro row spread" },
        el("div", null,
          el("h1", null, "Your library"),
          el("p", { class: "muted" }, stories.length
            ? plural(stories.length, "story", "stories") + ", kept in one place."
            : "A quiet place to keep, shape and organize your stories.")
        ),
        el("button", { class: "btn", type: "button", onclick: openForm }, "+ New story")
      ),
      formPanel,
      stories.length ? el("div", { class: "row filters" }, el("div", { class: "grow" }, search), formFilter, statusFilter) : null,
      grid
    );
  }

  function storyCard(story) {
    var words = storyWords(story);
    return el("a", { class: "card story-card", href: "#/story/" + story.id },
      el("div", null,
        el("span", { class: "pill" }, story.form),
        el("span", { class: "pill status" }, story.status)
      ),
      el("h2", null, story.title),
      story.logline ? el("p", { class: "logline" }, story.logline) : null,
      story.tags.length ? el("div", null, story.tags.map(function (t) { return el("span", { class: "pill tag" }, t); })) : null,
      el("p", { class: "small muted", style: "margin: 8px 0 0" },
        plural(story.parts.length, "part") + " · " + plural(words, "word") + " · updated " + niceDate(story.updatedAt))
    );
  }

  function storyView(story) {
    var partsList = el("ol", { class: "parts" });
    var flowPanel = el("aside", { class: "card flow" });

    function renderParts() {
      if (story.parts.length === 0) {
        partsList.replaceChildren(el("li", { class: "muted" },
          "No parts yet. Add a chapter, scene or section to begin writing."));
        return;
      }
      partsList.replaceChildren.apply(partsList, story.parts.map(function (part, i) {
        var beat = FLOW.filter(function (b) { return b.id === part.beat; })[0];
        return el("li", { class: "part" },
          el("span", { class: "part-num" }, String(i + 1) + "."),
          el("div", { class: "part-main" },
            el("a", { href: "#/story/" + story.id + "/part/" + part.id }, part.title || "Untitled part"),
            el("p", { class: "part-summary" },
              (beat ? beat.name + " · " : "") + plural(wordCount(part.text), "word") +
              (part.summary ? " · " + part.summary : ""))
          ),
          el("div", { class: "part-tools" },
            el("button", { class: "icon-btn", type: "button", title: "Move up", "aria-label": "Move up", disabled: i === 0,
              onclick: function () { movePart(i, -1); } }, "↑"),
            el("button", { class: "icon-btn", type: "button", title: "Move down", "aria-label": "Move down",
              disabled: i === story.parts.length - 1,
              onclick: function () { movePart(i, 1); } }, "↓")
          )
        );
      }));
    }

    function movePart(index, direction) {
      var target = index + direction;
      var moved = story.parts.splice(index, 1)[0];
      story.parts.splice(target, 0, moved);
      touch(story);
      renderParts();
      renderFlow();
    }

    function addPart() {
      var label = story.form === "Script" ? "Scene" : story.form === "Novel" ? "Chapter" : "Part";
      var part = { id: newId(), title: label + " " + (story.parts.length + 1), summary: "", beat: "", text: "" };
      story.parts.push(part);
      touch(story);
      location.hash = "#/story/" + story.id + "/part/" + part.id;
    }

    function renderFlow() {
      var missing = null;
      var steps = FLOW.map(function (beat) {
        var where = [];
        story.parts.forEach(function (p, i) { if (p.beat === beat.id) where.push(i + 1); });
        if (!where.length && !missing) missing = beat;
        return el("li", { class: "flow-step" + (where.length ? " done" : "") },
          el("h3", null, beat.name),
          el("p", null, beat.prompt),
          where.length ? el("div", { class: "where" }, (where.length > 1 ? "Parts " : "Part ") + where.join(", ")) : null
        );
      });
      flowPanel.replaceChildren(
        el("h2", null, "Story shape"),
        el("p", { class: "small muted" },
          "Most stories move through these five steps. Mark each part with the step it serves to see how your story flows."),
        el("ol", { class: "flow-steps" }, steps),
        missing
          ? el("div", { class: "hint" }, el("strong", null, "Next idea: "), missing.hint)
          : el("div", { class: "hint" }, "Every step has a place. Read it start to finish and see how it feels.")
      );
    }

    var titleInput = el("input", { class: "title-input", type: "text", value: story.title, "aria-label": "Story title",
      onchange: function (e) { story.title = e.target.value.trim() || "Untitled story"; touch(story); } });
    var loglineInput = el("textarea", { rows: 2, value: story.logline,
      placeholder: "In one or two sentences: who wants what, and what stands in their way?",
      onchange: function (e) { story.logline = e.target.value.trim(); touch(story); } });
    var formSelect = el("select", { onchange: function (e) { story.form = e.target.value; touch(story); } },
      options(FORMS, story.form));
    var statusSelect = el("select", { onchange: function (e) { story.status = e.target.value; touch(story); } },
      options(STATUSES, story.status));
    var tagsInput = el("input", { type: "text", value: story.tags.join(", "), placeholder: "Separate tags with commas",
      onchange: function (e) { story.tags = parseTags(e.target.value); touch(story); } });

    function deleteStory() {
      var ok = window.confirm("Delete “" + story.title + "” and everything in it? This can't be undone.");
      if (!ok) return;
      stories = stories.filter(function (s) { return s.id !== story.id; });
      saveStories();
      location.hash = "#/";
    }

    renderParts();
    renderFlow();

    return el("div", null,
      el("a", { class: "back", href: "#/" }, "← Library"),
      el("div", { class: "story-layout" },
        el("section", null,
          titleInput,
          el("div", { class: "row", style: "margin: 8px 0 16px" },
            el("label", { class: "field" }, el("span", null, "Form"), formSelect),
            el("label", { class: "field" }, el("span", null, "Stage"), statusSelect),
            el("label", { class: "field grow" }, el("span", null, "Tags"), tagsInput)
          ),
          el("label", { class: "field" }, el("span", null, "What it's about"), loglineInput),
          el("div", { class: "card" },
            el("div", { class: "row spread", style: "margin-bottom: 8px" },
              el("h2", { style: "margin: 0" }, "Parts"),
              el("span", { class: "small muted" }, plural(storyWords(story), "word") + " in total")
            ),
            partsList,
            el("button", { class: "btn", type: "button", onclick: addPart }, "+ Add a part")
          ),
          el("p", { style: "margin-top: 24px" },
            el("button", { class: "btn btn-danger btn-small", type: "button", onclick: deleteStory }, "Delete this story"))
        ),
        flowPanel
      )
    );
  }

  function partView(story, part) {
    var index = story.parts.indexOf(part);
    var counter = el("span", { class: "saved-note" });
    var saveTimer;

    function updateCount() {
      counter.textContent = plural(wordCount(part.text), "word") + " · saved";
    }

    function scheduleSave() {
      counter.textContent = plural(wordCount(part.text), "word") + " · saving…";
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { touch(story); updateCount(); }, 500);
    }

    var beatSelect = el("select", { "aria-label": "Story step",
      onchange: function (e) { part.beat = e.target.value; touch(story); renderBeatPrompt(); } },
      el("option", { value: "", selected: !part.beat }, "Not marked yet"),
      FLOW.map(function (b) { return el("option", { value: b.id, selected: part.beat === b.id }, b.name); })
    );
    var beatPrompt = el("p", { class: "small muted", style: "margin: 4px 0 0" });
    function renderBeatPrompt() {
      var beat = FLOW.filter(function (b) { return b.id === part.beat; })[0];
      beatPrompt.textContent = beat ? "Ask yourself: " + beat.prompt : "Which step of the story does this part serve?";
    }
    renderBeatPrompt();

    var text = el("textarea", { class: "writing-area", value: part.text, placeholder: "Begin writing…", "aria-label": "Your writing",
      oninput: function (e) { part.text = e.target.value; scheduleSave(); } });

    function deletePart() {
      if (!window.confirm("Delete “" + (part.title || "this part") + "”? This can't be undone.")) return;
      story.parts.splice(story.parts.indexOf(part), 1);
      touch(story);
      location.hash = "#/story/" + story.id;
    }

    var prev = story.parts[index - 1];
    var next = story.parts[index + 1];

    updateCount();
    setTimeout(function () { text.focus(); }, 0);

    return el("div", null,
      el("a", { class: "back", href: "#/story/" + story.id }, "← " + story.title),
      el("div", { class: "row" },
        el("label", { class: "field grow" }, el("span", null, "Part " + (index + 1) + " title"),
          el("input", { type: "text", value: part.title,
            onchange: function (e) { part.title = e.target.value.trim(); touch(story); } })),
        el("label", { class: "field" }, el("span", null, "Story step"), beatSelect)
      ),
      beatPrompt,
      el("label", { class: "field", style: "margin-top: 12px" }, el("span", null, "Summary (a line to remind yourself what happens)"),
        el("input", { type: "text", value: part.summary,
          onchange: function (e) { part.summary = e.target.value.trim(); touch(story); } })),
      text,
      el("div", { class: "row spread", style: "margin-top: 10px" },
        counter,
        el("div", { class: "row", style: "gap: 6px" },
          prev ? el("a", { class: "btn btn-quiet btn-small", href: "#/story/" + story.id + "/part/" + prev.id }, "← Previous") : null,
          next ? el("a", { class: "btn btn-quiet btn-small", href: "#/story/" + story.id + "/part/" + next.id }, "Next →") : null,
          el("button", { class: "btn btn-danger btn-small", type: "button", onclick: deletePart }, "Delete part")
        )
      )
    );
  }

  function notFound() {
    return el("div", { class: "empty" },
      el("h2", null, "That page couldn't be found"),
      el("p", null, el("a", { href: "#/" }, "Return to your library"))
    );
  }

  /* ---------- 5. Router ---------- */

  function route() {
    var parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    if (parts.length === 0) return show(libraryView());
    if (parts[0] === "story") {
      var story = findStory(parts[1]);
      if (!story) return show(notFound());
      if (parts[2] === "part") {
        var part = findPart(story, parts[3]);
        return show(part ? partView(story, part) : notFound());
      }
      document.title = story.title + " · Story Forge";
      return show(storyView(story));
    }
    show(notFound());
  }

  window.addEventListener("hashchange", function () {
    document.title = "Story Forge";
    route();
  });

  /* ---------- Backup and restore ---------- */

  document.getElementById("export-btn").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify({ app: "story-forge", version: 1, stories: stories }, null, 2)],
      { type: "application/json" });
    var link = el("a", { href: URL.createObjectURL(blob),
      download: "story-forge-backup-" + new Date().toISOString().slice(0, 10) + ".json" });
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast("Backup saved to your downloads.");
  });

  document.getElementById("import-input").addEventListener("change", function (e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        var incoming = Array.isArray(data) ? data : data.stories;
        if (!Array.isArray(incoming)) throw new Error("No stories found");
        var added = 0;
        incoming.forEach(function (s) {
          if (!s || !s.id || findStory(s.id)) return;
          var now = new Date().toISOString();
          stories.push({
            id: String(s.id),
            title: String(s.title || "Untitled story"),
            form: FORMS.indexOf(s.form) !== -1 ? s.form : "Other",
            status: STATUSES.indexOf(s.status) !== -1 ? s.status : STATUSES[0],
            logline: String(s.logline || ""),
            tags: Array.isArray(s.tags) ? s.tags.map(String) : [],
            parts: (Array.isArray(s.parts) ? s.parts : []).filter(Boolean).map(function (p) {
              return { id: String(p.id || newId()), title: String(p.title || ""), summary: String(p.summary || ""),
                beat: String(p.beat || ""), text: String(p.text || "") };
            }),
            createdAt: s.createdAt || now,
            updatedAt: s.updatedAt || now
          });
          added++;
        });
        saveStories();
        toast(added ? "Restored " + plural(added, "story", "stories") + "." : "Those stories are already here.");
        route();
      } catch (err) {
        toast("That file doesn't look like a Story Forge backup.");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  });

  route();
})();
