import {
  statuses,
  sexes,
  escapeHtml as esc,
  validateRabbits,
  filterRabbits,
} from "./model";
import type { Rabbit } from "./types";
import { openDB, readLocal, saveLocal } from "./storage";
import { required as $, optional } from "./dom";
const main = $("main");
let heroCleanup: (() => void) | undefined;
let rows: Rabbit[] = [],
  seed: Rabbit[] = [];
let dirty = false,
  editorPhotos: string[] = [],
  toastTimer: ReturnType<typeof setTimeout> | undefined;
async function persist(next: Rabbit[]): Promise<void> {
  await saveLocal(next);
  rows = next;
}
const placeholder = "assets/placeholder.svg";
const image = (r: Rabbit) => esc(r.photos[0] || placeholder);
function toast(message: string) {
  $("#toast").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 5000);
}
const card = (r: Rabbit) =>
  `<a class="rabbit-card" href="#/rabbit/${encodeURIComponent(r.id)}"><div class="card-photo"><img src="${image(r)}" alt="${esc(r.name)}" loading="lazy"><span class="pill">${esc(r.sex)}</span></div><div class="card-body"><div class="card-title"><h3>${esc(r.name)}</h3><span aria-hidden="true">↗</span></div><p>${esc(r.location)}</p><div class="chips">${r.tags
    .filter(
      (t) =>
        t.toLowerCase() !== r.sex.toLowerCase() &&
        t.toLowerCase() !== r.location.toLowerCase(),
    )
    .slice(0, 3)
    .map((t) => `<span class="pill">${esc(t)}</span>`)
    .join("")}</div></div></a>`;
const options = (values: readonly string[], current = "") =>
  values
    .map(
      (v) =>
        `<option value="${esc(v)}" ${v === current ? "selected" : ""}>${esc(v)}</option>`,
    )
    .join("");
const pageTitle = (eyebrow: string, title: string, body: string) =>
  `<div class="page-title"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p>${body}</p></div>`;
function home() {
  const available = rows.filter((r) => r.status === "available");
  const slides = [
    { src: "assets/brand/hero.jpg", name: "VRRA" },
    ...available
      .filter((r) => r.photos.length)
      .slice(0, 4)
      .map((r) => ({ src: r.photos[0]!, name: r.name })),
  ];
  return `<section class="staging-hero" aria-label="VRRA homepage slideshow"><div class="hero-slides" aria-hidden="true">${slides.map((s, i) => `<img class="hero-slide ${i === 0 ? "is-active" : ""}" src="${esc(s.src)}" alt="" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>`).join("")}</div><div class="christmas-lights" aria-hidden="true"></div><img class="christmas-tree" src="assets/brand/christmas-tree.svg" alt="" aria-hidden="true"><div class="wrap hero-content"><h1>Vancouver Rabbit<br>Rescue &amp; Advocacy</h1><h2>Rescue, Shelter and<br>Adopt Rabbits as House Pets</h2><p>Participate in our animal-saving mission and help us continue creating a better tomorrow for our rescues.</p><div class="hero-actions"><a class="button" href="#/rabbits">Adoptable Rabbits</a><a class="scroll-more" href="#how-it-works">Scroll More ↓</a></div><div class="hero-controls" role="group" aria-label="Hero slideshow controls"><button id="hero-prev" aria-label="Previous hero photo">←</button><span id="hero-count">1 / ${slides.length}</span><button id="hero-next" aria-label="Next hero photo">→</button></div></div></section><section class="wrap section" id="how-it-works"><h2 class="center-heading">6 Ways to help Rabbits</h2><div class="help-grid"><article><h3><a href="#/rabbits">1. Adopt</a></h3><p>Adopting a homeless animal means not only giving them a new life, but also freeing up space for another rabbit in need. So many rabbits are waiting at rescues for homes they all deserve!</p></article><article><h3><a href="#/demo/store">2. Support</a></h3><p>Like, share, attend, and discuss! Spread the word and shop our VRRA store—every penny goes to the rabbits.</p></article><article><h3><a href="#/demo/volunteer-foster">3. Foster</a></h3><p>Fostering saves lives and is very rewarding! Foster families help rabbits become more adoptable by providing positive environments and reducing shelter stress.</p></article><article><h3><a href="#/demo/volunteer-foster">4. Volunteer</a></h3><p>Fundraising, cage cleaning, social media, admin, communications, event planning—admin… everyone has a skill or talent rabbits can benefit from!</p></article><article><h3><a href="#/demo/donate">5. Donate</a></h3><p>Rescuing animals isn’t cheap. From feed to vet costs, there’s all kinds of expenses to cover. Every little bit helps a lot!</p></article><article><h3><a href="#/demo/rescue/surrenders-feral-rabbits">6. Surrenders and Feral Rabbits</a></h3><p>Some rabbits are surrendered by owners or abandoned outdoors, where they can’t survive on their own. VRRA helps rescue and care for these rabbits.</p></article></div></section><section class="adoption-section"><div class="wrap section"><div class="section-head"><h2>Rabbits for adoption</h2><a class="button" href="#/rabbits">Adoptable Rabbits</a></div><div class="rabbit-grid">${available.slice(0, 3).map(card).join("") || "<p>No available rabbits in this demo.</p>"}</div></div></section><section class="wrap section donation-section"><h2>Help Us Help Them</h2><p>Your donation provides food, shelter, and medical care for rabbits in need. Every dollar makes a difference.<br>Give today and be a part of their rescue story.</p><a class="button" href="#/demo/donate">DONATE</a></section>`;
}
function browse() {
  const active = rows.filter((r) => r.status === "available");
  return `<section class="wrap">${pageTitle("", "Rabbits for adoption", "")}<form class="filters" id="filters"><label>Search rabbits<input name="query" type="search" placeholder="Name, personality, colour…"></label><label>Sex<select name="sex"><option value="">Any sex</option>${options(sexes)}</select></label><label>Location<select name="location"><option value="">All locations</option>${options([...new Set(active.map((r) => r.location))].sort())}</select></label><label>Tag<select name="tag"><option value="">All tags</option>${options([...new Set(active.flatMap((r) => r.tags))].sort())}</select></label></form><div class="results-meta"><span id="result-count" role="status"></span><button class="text-button" id="clear-filters">Clear filters</button></div><div class="rabbit-grid" id="results"></div></section>`;
}
function updateResults() {
  const result = filterRabbits(
    rows,
    Object.fromEntries(new FormData($<HTMLFormElement>("#filters"))),
  );
  $("#result-count").textContent =
    `${result.length} ${result.length === 1 ? "rabbit profile" : "rabbit profiles"}`;
  $("#results").innerHTML =
    result.map(card).join("") ||
    '<div class="empty"><h3>No rabbits match just yet.</h3><p>Try another name or clear a filter.</p></div>';
}
function profile(id: string) {
  const r = rows.find((r) => r.id === id);
  if (!r) return notFound();
  return `<section class="wrap"><a class="back" href="#/rabbits">← Back to the rabbits</a><div class="profile"><div><img id="profile-photo" class="profile-main" src="${image(r)}" alt="${esc(r.name)}"><div class="gallery">${r.photos.map((p, i) => `<button data-photo="${i}" aria-label="View photo ${i + 1} of ${esc(r.name)}" aria-pressed="${i === 0}"><img src="${esc(p)}" alt="" loading="lazy"></button>`).join("")}</div></div><div class="profile-info"><span class="pill ${r.status}">${statuses[r.status]} · demo</span><h1>Meet ${esc(r.name)}.</h1><div class="facts"><div><small>Sex</small>${esc(r.sex)}</div><div><small>Location</small>${esc(r.location)}</div></div><div class="chips">${r.tags.map((t) => `<span class="pill">${esc(t)}</span>`).join("")}</div><div class="description">${esc(r.description)}</div><div class="notice">This is a sample profile from an earlier import. Check with VRRA for current availability.</div><a class="button" href="#/demo/adoption/how-to-adopt">Read adoption information ↗</a></div></div></section>`;
}
const demoPages: Record<string, string> = {
  adoption: "Adopt",
  "adoption/how-to-adopt": "How to adopt",
  "volunteer-foster": "Volunteer & Foster",
  rescue: "Rescue",
  "rescue/happy-tails": "Happy Tails",
  "rescue/surrenders-feral-rabbits": "Surrenders & Feral Rabbits",
  "about-us": "About Us",
  learn: "Learn",
  "learn/resources": "Resources",
  store: "Store",
  donate: "Donate",
  search: "Website search",
};
function demoPage(slug: string) {
  const title = demoPages[slug] || "Page";
  return `<section class="wrap section"><div class="demo-placeholder"><span class="pill">Demo POC</span><h1>${esc(title)}</h1><h2>This page is not ready yet.</h2><p>This website is a demo proof of concept. This section has not been built yet.</p><p>You can explore the homepage, adoptable rabbits, and staff demo.</p><div class="actions"><a class="button" href="#/">Back to homepage</a><a class="button secondary" href="#/rabbits">Adoptable Rabbits</a></div></div></section>`;
}
function staffTabs(benefits = false) {
  return `<nav class="staff-tabs" aria-label="Staff demo sections"><a href="#/staff" ${!benefits ? 'aria-current="page"' : ""}>Rabbit directory</a><a href="#/staff/benefits" ${benefits ? 'aria-current="page"' : ""}>Benefits of switching over from WordPress</a></nav>`;
}
function benefits() {
  const advantages = [
    [
      "01",
      "Quick, easy modifications",
      "Change a heading, swap a homepage photo, or adjust a seasonal colour scheme from one place. Shared templates carry design changes across the site, without rebuilding every page.",
    ],
    [
      "02",
      "Less time managing rabbit listings",
      "A focused form for name, photos, description, location, tags, and adoption status. No duplicating pages or arranging blocks. Mark a rabbit adopted while keeping its record.",
    ],
    [
      "03",
      "Consistent pages",
      "Every rabbit follows the same layout. Staff edit the information, while the template keeps photos, adoption actions, and mobile formatting consistent.",
    ],
    [
      "04",
      "A lighter public website",
      "Static pages can be served without running WordPress, PHP, and database queries for each visit. Actual speed still depends on image sizes, hosting, and implementation.",
    ],
    [
      "05",
      "Designed for phones",
      "Readable layouts, touch-friendly navigation, searchable listings, and forms built around how visitors and volunteers use the site on mobile.",
    ],
    [
      "06",
      "Fewer plugin conflicts",
      "Reduce dependence on overlapping page builders and plugins. There are still software dependencies to maintain, but fewer separate tools controlling the same layout.",
    ],
    [
      "07",
      "Features that fit VRRA",
      "Search and tags already work in this demo. Future additions can support bonded pairs, more detailed filters, and workflows shaped around the rescue’s needs.",
    ],
    [
      "08",
      "Traceable, reversible changes",
      "Git records code changes. A future publishing system can also record content revisions, identify who published them, and restore an earlier version when needed.",
    ],
  ];
  return `<section class="wrap section benefits-page">${staffTabs(true)}<p class="eyebrow">A purpose-built website for VRRA</p><h1 class="benefits-title">Benefits of switching over from WordPress</h1><p class="benefits-lead">Less time maintaining pages. More time keeping rabbit information accurate.</p><p class="benefits-context">WordPress can be fast and reliable. The opportunity is to simplify VRRA’s current setup and give volunteers tools designed for their everyday work.</p>
 <div class="benefits-grid">${advantages.map(([n, title, body]) => `<article class="benefit-card"><span class="benefit-number">${n}</span><h2>${title}</h2><p>${body}</p></article>`).join("")}</div>
 <section class="benefits-feature"><span class="pill">Proposed staff feature</span><h2>Update the homepage without editing code</h2><p>A “Website content” tab could let staff change approved text and images while protecting the layout. Small content updates would be a short form edit and preview, rather than a developer task. New layouts and features would still require development.</p><ul class="content-options"><li>Homepage heading and introduction</li><li>Hero photos and their order</li><li>“Ways to help” text</li><li>Contact details and social links</li><li>Seasonal theme selection</li></ul>
 <figure class="publishing-mock"><figcaption><strong>Editor concept</strong> · Illustration only — these controls do not save or publish.</figcaption><div class="mock-columns"><div class="mock-editor"><div class="mock-top">Website content <span class="pill">Draft</span></div><div class="mock-label">Homepage heading</div><div class="mock-field">Vancouver Rabbit Rescue &amp; Advocacy</div><div class="mock-label">Introduction</div><div class="mock-field">Rescue, Shelter and Adopt Rabbits as House Pets</div><div class="mock-label">Hero photo</div><img class="mock-thumb" src="assets/brand/hero.jpg" alt="Example homepage rabbit photo" loading="lazy"><div class="mock-label">Seasonal theme</div><div class="mock-field">Christmas · evergreen &amp; cranberry</div><div class="mock-buttons" aria-hidden="true"><span>Save draft</span><span>Preview →</span></div></div><div class="mock-preview"><div class="mock-top">Preview <span class="pill">Not live</span></div><div class="mock-preview-hero"><img src="assets/brand/hero.jpg" alt="" loading="lazy"><div><h3>Vancouver Rabbit Rescue &amp; Advocacy</h3><p>Rescue, Shelter and Adopt Rabbits as House Pets</p></div></div><p class="mock-note">Check the real page layout before anything goes live. Include a mobile preview for volunteers editing on a phone.</p><div class="mock-buttons" aria-hidden="true"><span>Back to edit</span><span>Publish changes</span></div></div></div></figure></section>
 <section class="benefits-feature"><h2>Edit → Save draft → Preview → Publish</h2><ol class="workflow-steps"><li><strong>Edit</strong><p>Update text or upload photos in a focused staff form.</p></li><li><strong>Save draft</strong><p>Store changes privately without changing the public site.</p></li><li><strong>Preview</strong><p>Check desktop and mobile layouts before publishing.</p></li><li><strong>Publish</strong><p>An authenticated service commits approved changes to GitHub; automated checks build and deploy the site.</p></li></ol><p>Staff would not need to use GitHub themselves. For extra review, drafts could create a branch and pull request automatically, with publishing merging the approved changes.</p><p>Instant previews can render inside the editor. A shareable preview link needs separate preview hosting; GitHub Pages does not automatically provide a preview for each draft.</p></section>
 <section class="readiness-grid"><div class="readiness-card"><span class="pill">Working in this POC</span><h2>What you can try today</h2><ul><li>Static hosting and responsive layouts</li><li>Rabbit search, tags, and filters</li><li>Consistent profiles and photo galleries</li><li>Add, edit, and remove rabbits in this browser</li><li>JSON export and import for demo records</li><li>Central design changes, demonstrated by the Christmas theme</li></ul><a class="button secondary" href="#/staff">Try the rabbit directory</a></div><div class="readiness-card"><span class="pill">Still to build</span><h2>Before real staff publishing</h2><ul><li>Staff sign-in and server-enforced permissions</li><li>Shared records, drafts, and image storage</li><li>The website content editor and previews</li><li>Secure automatic commits and deployment status</li><li>Conflict checks when two people edit</li><li>Content revision history and rollback</li><li>Automated backups and tested restores</li></ul></div></section>
 <aside class="benefits-caveat"><h2>A simpler workflow still needs maintenance</h2><p>A custom site makes us responsible for security, accessibility, updates, backups, and clear documentation. WordPress already offers a mature editing system and a large support ecosystem. We should avoid replacing plugin dependence with dependence on one developer.</p><p>GitHub Pages alone cannot securely write commits. Publishing needs a small backend or a Git-connected content service; repository write credentials must never be placed in browser code. Photos should use dedicated image storage as the library grows.</p><p><strong>Today’s staff demo saves only in your browser.</strong> It has no shared publishing or staff authentication. Git history is not a substitute for backups of records and uploaded photos. Faster updates and lower maintenance are goals, not guarantees.</p></aside></section>`;
}
function staff() {
  return `<section class="wrap">${staffTabs()}${pageTitle("A simpler way to care", "Your rabbit directory", "Add a new arrival, update a story, or mark a bunny as adopted—all in one place.")}<div class="notice"><strong>Staff workflow demo · saved on this browser only</strong>No sign-in or shared publishing yet. Changes affect your preview here, not WordPress or other visitors. Export a backup to keep or transfer your work. Never enter adopter information here.</div><div class="staff-toolbar"><label>Find a rabbit<input type="search" id="staff-search" placeholder="Search names, tags, descriptions…"></label><label>Status<select id="staff-status"><option value="">All statuses</option>${Object.entries(
    statuses,
  )
    .map(([v, t]) => `<option value="${v}">${t}</option>`)
    .join(
      "",
    )}</select></label><a class="button" href="#/staff/new">+ Add a rabbit</a></div><p class="staff-count" id="staff-count" role="status"></p><div class="staff-list" id="staff-list"></div><div class="actions"><button class="button secondary" id="export">Export backup</button><label class="button secondary import-label">Import backup<input id="import" type="file" accept="application/json,.json" aria-label="Import rabbit backup"></label><button class="text-button" id="reset">Reset demo data</button></div><p class="hint">Available profiles appear on the public preview. Draft, On hold, and Adopted profiles stay in this staff list. Export includes uploaded photos.</p></section>`;
}
function staffList() {
  const filtered = filterRabbits(rows, {
    staff: true,
    query: $<HTMLInputElement>("#staff-search").value,
    status: $<HTMLSelectElement>("#staff-status").value,
  });
  $("#staff-count").textContent =
    `${filtered.length} of ${rows.length} profiles`;
  $("#staff-list").innerHTML =
    filtered
      .map(
        (r) =>
          `<div class="staff-row"><img src="${image(r)}" alt="" loading="lazy"><div><h3>${esc(r.name)}</h3><p>${esc(r.sex)} · ${esc(r.location || "Location not set")}</p></div><span class="pill ${r.status}">${statuses[r.status]}</span><a class="button small secondary" href="#/staff/edit/${r.id}" aria-label="Edit ${esc(r.name)}">Edit ↗</a></div>`,
      )
      .join("") || '<div class="empty">No matching rabbits.</div>';
}
function editor(id?: string) {
  const r = id
    ? rows.find((r) => r.id === id)
    : {
        name: "",
        sex: "Unknown",
        status: "draft",
        location: "",
        description: "",
        tags: [],
        photos: [],
      };
  if (!r) return notFound();
  editorPhotos = [...r.photos];
  return `<section class="wrap"><a class="back" href="#/staff">← Rabbit directory</a>${pageTitle("Staff workflow demo", id ? "Edit " + esc(r.name) : "Welcome a new bunny", "Fill in the details once. The listing and profile take care of themselves.")}<form id="rabbit-form" data-id="${esc(id || "")}"><div class="editor-layout"><div class="panel"><h2>Rabbit details</h2><div class="fields"><label class="full">Name *<input name="name" value="${esc(r.name)}" required maxlength="120" placeholder="e.g. Simone and Norman"></label><label>Sex<select name="sex">${options(sexes, r.sex)}</select></label><label>Adoption status<select name="status">${Object.entries(
    statuses,
  )
    .map(
      ([v, t]) =>
        `<option value="${v}" ${v === r.status ? "selected" : ""}>${t}</option>`,
    )
    .join(
      "",
    )}</select></label><label class="full">Location<input name="location" value="${esc(r.location)}" maxlength="160" list="locations" placeholder="e.g. South Surrey"><datalist id="locations"><option>South Surrey</option><option>Vancouver</option></datalist></label><label class="full">Their story<textarea name="description" maxlength="20000" rows="10" placeholder="Personality, care needs, favourite things, and the home they would love…">${esc(r.description)}</textarea></label><label class="full">Tags<input name="tags" value="${esc(r.tags.join(", "))}" placeholder="gentle, young, black, bonded pair"><span class="hint">Separate tags with commas. Tags are searchable and available as filters.</span></label></div></div><aside class="panel"><h2>Photos</h2><p class="hint">The cover photo appears in the rabbit list. Upload up to 12 JPEG, PNG, or WebP photos, 10 MB each. We resize them for a faster website.</p><label>Add photos<input type="file" id="photos" accept="image/jpeg,image/png,image/webp" multiple></label><div id="photo-list" class="photo-editor"></div><div class="notice">Save as Draft until ready. Available profiles need a location, a story, and at least one photo.</div></aside></div><p id="form-error" class="form-error" role="alert"></p><div class="save-bar"><div class="actions"><button class="button" type="submit" id="save-rabbit">Save browser draft</button><a class="button secondary" href="#/staff">Cancel</a></div>${id ? '<button class="button danger" type="button" id="delete-rabbit">Remove profile</button>' : ""}</div></form></section>`;
}
function photoList() {
  $("#photo-list").innerHTML = editorPhotos
    .map(
      (p, i) =>
        `<div><img src="${esc(p)}" alt="Rabbit photo ${i + 1}"><div class="photo-controls">${i ? `<button type="button" data-cover="${i}">Make cover</button>` : "<span>Cover photo</span>"}<button type="button" data-remove="${i}" aria-label="Remove photo ${i + 1}">Remove</button></div></div>`,
    )
    .join("");
}
async function resizePhoto(file: File): Promise<string> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw new Error("Choose JPEG, PNG, or WebP photos smaller than 10 MB.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Photo processing is unavailable.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
function notFound() {
  return '<section class="wrap section"><h1>That bunny hopped elsewhere.</h1><a class="button" href="#/rabbits">Meet the rabbits</a></section>';
}
function errorText(error: unknown) {
  const e = error instanceof Error ? error : new Error("Something went wrong.");
  return e.name === "QuotaExceededError"
    ? "Browser storage is full. Export a backup, then remove some photos before trying again."
    : e.message ||
        "Something went wrong. Your saved profiles have not been changed.";
}
function bind() {
  const hero = optional<HTMLElement>(".staging-hero");
  if (hero) {
    const slides = [...hero.querySelectorAll<HTMLImageElement>(".hero-slide")];
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let index = 0,
      paused = motion.matches;
    const show = (direction: number) => {
      slides[index]?.classList.remove("is-active");
      index = (index + direction + slides.length) % slides.length;
      slides[index]?.classList.add("is-active");
      $("#hero-count").textContent = `${index + 1} / ${slides.length}`;
    };
    const stop = () => {
      paused = true;
    };
    $("#hero-prev").onclick = () => {
      stop();
      show(-1);
    };
    $("#hero-next").onclick = () => {
      stop();
      show(1);
    };
    hero
      .querySelector(".hero-controls")
      ?.addEventListener("keydown", (event) => {
        const e = event as KeyboardEvent;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          stop();
          show(e.key === "ArrowLeft" ? -1 : 1);
        }
      });
    let touchStart: { x: number; y: number } | undefined;
    hero.addEventListener(
      "touchstart",
      (e) => {
        const t = e.touches[0];
        touchStart = t ? { x: t.clientX, y: t.clientY } : undefined;
      },
      { passive: true },
    );
    hero.addEventListener(
      "touchend",
      (e) => {
        const t = e.changedTouches[0];
        if (t && touchStart) {
          const dx = t.clientX - touchStart.x,
            dy = t.clientY - touchStart.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            stop();
            show(dx < 0 ? 1 : -1);
          }
        }
        touchStart = undefined;
      },
      { passive: true },
    );
    hero
      .querySelectorAll("a")
      .forEach((a) => a.addEventListener("focus", stop));
    hero.addEventListener("pointerdown", stop);
    hero.addEventListener("focusin", stop);
    const onMotion = () => {
      if (motion.matches) stop();
    };
    motion.addEventListener("change", onMotion);
    const timer = setInterval(() => {
      if (
        !paused &&
        !document.hidden &&
        hero.getBoundingClientRect().bottom > 0
      )
        show(1);
    }, 6500);
    heroCleanup = () => {
      clearInterval(timer);
      motion.removeEventListener("change", onMotion);
    };
  }

  if (optional("#filters")) {
    const f = $<HTMLFormElement>("#filters");
    f.addEventListener("submit", (e) => e.preventDefault());
    f.addEventListener("input", updateResults);
    $("#clear-filters").onclick = () => {
      f.reset();
      updateResults();
    };
    updateResults();
  }
  document.querySelectorAll<HTMLElement>("[data-photo]").forEach(
    (b) =>
      (b.onclick = () => {
        const r = rows.find((r) => r.id === location.hash.split("/")[2]);
        $<HTMLImageElement>("#profile-photo").src =
          r?.photos[Number(b.dataset.photo)] ?? placeholder;
        document
          .querySelectorAll<HTMLElement>("[data-photo]")
          .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      }),
  );
  if (optional("#staff-list")) {
    staffList();
    $<HTMLInputElement>("#staff-search").oninput = staffList;
    $<HTMLSelectElement>("#staff-status").onchange = staffList;
    $("#export").onclick = () => {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "rabbits.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast("Backup exported, including uploaded photos.");
    };
    $<HTMLInputElement>("#import").onchange = async (e) => {
      const input = e.currentTarget as HTMLInputElement;
      const file = input.files?.[0];
      if (!file) return;
      try {
        if (file.size > 40 * 1024 * 1024)
          throw new Error("This backup is larger than the 40 MB demo limit.");
        const next = validateRabbits(JSON.parse(await file.text()));
        if (
          !confirm(
            `Replace this browser’s ${rows.length} profiles with ${next.length} imported profiles? Export first if you need a backup.`,
          )
        )
          return;
        await persist(next);
        staffList();
        toast("Backup imported to this browser.");
      } catch (err) {
        alert(errorText(err));
      } finally {
        input.value = "";
      }
    };
    $("#reset").onclick = async () => {
      if (
        confirm(
          "Replace browser edits with the original sample profiles? Export a backup first to keep your work.",
        )
      ) {
        try {
          await persist(structuredClone(seed));
          staffList();
          toast("Sample data restored.");
        } catch (e) {
          alert(errorText(e));
        }
      }
    };
  }
  const form = optional<HTMLFormElement>("#rabbit-form");
  if (form) {
    photoList();
    form.addEventListener("input", () => (dirty = true));
    $("#photo-list").onclick = (e) => {
      const b = e.target instanceof Element ? e.target.closest("button") : null;
      if (!b) return;
      if (b.dataset.cover) {
        const [photo] = editorPhotos.splice(Number(b.dataset.cover), 1);
        editorPhotos.unshift(photo);
      } else if (b.dataset.remove !== undefined)
        editorPhotos.splice(Number(b.dataset.remove), 1);
      dirty = true;
      photoList();
    };
    $<HTMLInputElement>("#photos").onchange = async (e) => {
      const input = e.currentTarget as HTMLInputElement;
      const files = Array.from(input.files ?? []),
        save = $<HTMLButtonElement>("#save-rabbit");
      save.disabled = true;
      input.disabled = true;
      try {
        if (files.length + editorPhotos.length > 12)
          throw new Error("Use up to 12 photos per rabbit.");
        const added = [];
        for (const f of files) added.push(await resizePhoto(f));
        editorPhotos.push(...added);
        dirty = true;
        photoList();
        $("#form-error").textContent = "";
      } catch (err) {
        $("#form-error").textContent = errorText(err);
      } finally {
        save.disabled = false;
        input.disabled = false;
        input.value = "";
      }
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const button = $<HTMLButtonElement>("#save-rabbit");
      button.disabled = true;
      try {
        const data = Object.fromEntries(
          Array.from(new FormData(form), ([key, value]) => [
            key,
            String(value),
          ]),
        );
        const r = {
          ...data,
          id: form.dataset.id || crypto.randomUUID(),
          tags: data.tags.split(","),
          photos: editorPhotos,
        };
        const next = validateRabbits(
          form.dataset.id
            ? rows.map((old) => (old.id === r.id ? r : old))
            : [r, ...rows],
        );
        await persist(next);
        dirty = false;
        location.hash = "/staff";
        toast("Saved in this browser. Public preview updated.");
      } catch (err) {
        $("#form-error").textContent = errorText(err);
      } finally {
        button.disabled = false;
      }
    };
    const del = optional<HTMLButtonElement>("#delete-rabbit");
    if (del)
      del.onclick = async () => {
        if (
          confirm(
            "Remove this profile from the browser demo? Export a backup first if you want to restore it later.",
          )
        ) {
          try {
            await persist(rows.filter((r) => r.id !== form.dataset.id));
            dirty = false;
            location.hash = "/staff";
            toast("Profile removed from this browser.");
          } catch (err) {
            $("#form-error").textContent = errorText(err);
          }
        }
      };
  }
}
function render() {
  const path = location.hash.replace(/^#/, "") || "/";
  if (path === "main") {
    main.focus();
    return;
  }
  if (path === "how-it-works") {
    if (!optional("#how-it-works")) {
      main.innerHTML = home();
      bind();
    }
    $("#how-it-works")?.scrollIntoView({ behavior: "smooth" });
    return;
  }
  heroCleanup?.();
  heroCleanup = undefined;
  const parts = path.split("/");
  main.innerHTML =
    path === "/"
      ? home()
      : parts[1] === "demo"
        ? demoPage(parts.slice(2).join("/").replace(/\/$/, ""))
        : path === "/staff/benefits"
          ? benefits()
          : parts[1] === "rabbits"
            ? browse()
            : parts[1] === "rabbit"
              ? profile(decodeURIComponent(parts[2] || ""))
              : path === "/staff"
                ? staff()
                : path === "/staff/new"
                  ? editor()
                  : parts[1] === "staff" && parts[2] === "edit"
                    ? editor(parts[3])
                    : notFound();
  document.querySelectorAll<HTMLElement>("[data-nav]").forEach((a) => {
    const active =
      a.dataset.nav ===
      (parts[1] === "staff"
        ? "staff"
        : parts[1] === "rabbit" || parts[1] === "rabbits"
          ? "rabbits"
          : "home");
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.title = `${parts[1] === "staff" ? "Staff demo" : parts[1] === "rabbits" ? "Meet the rabbits" : parts[1] === "rabbit" ? "Rabbit profile" : "Vancouver Rabbit Rescue & Advocacy"} · VRRA`;
  if (parts[1] === "demo")
    document.title = `${demoPages[parts.slice(2).join("/")] || "Page"} · Demo POC · VRRA`;
  bind();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}
document.addEventListener("click", (e) => {
  const a = e.target instanceof Element ? e.target.closest("a") : null;
  if (
    dirty &&
    a?.getAttribute("href")?.startsWith("#") &&
    !confirm("Leave without saving these edits?")
  )
    e.preventDefault();
  else if (a?.getAttribute("href")?.startsWith("#")) dirty = false;
});
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
let previousHash = location.hash;
window.addEventListener("hashchange", () => {
  if (dirty && !confirm("Leave without saving these edits?")) {
    history.replaceState(null, "", previousHash || location.pathname);
    return;
  }
  dirty = false;
  previousHash = location.hash;
  render();
});
document.addEventListener(
  "error",
  (e) => {
    if (
      e.target instanceof HTMLImageElement &&
      !e.target.src.endsWith("/" + placeholder)
    )
      e.target.src = placeholder;
  },
  true,
);
try {
  const response = await fetch("data/rabbits.json");
  if (!response.ok) throw new Error("Could not load sample profiles.");
  seed = validateRabbits(await response.json());
  await openDB();
  const saved = await readLocal();
  rows = saved ? validateRabbits(saved) : structuredClone(seed);
  render();
} catch (e) {
  main.innerHTML = `<section class="wrap section"><h1>We couldn’t load the demo.</h1><p>${esc(errorText(e))}</p><p>Please allow browser storage and reload. Run this project through a local web server or GitHub Pages, rather than opening the HTML file directly.</p></section>`;
}

const menuToggle = $<HTMLButtonElement>(".menu-toggle");
menuToggle.onclick = () => {
  const expanded = menuToggle.getAttribute("aria-expanded") !== "true";
  menuToggle.setAttribute("aria-expanded", String(expanded));
  $("#primary-nav").classList.toggle("is-open", expanded);
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document
      .querySelectorAll<HTMLDetailsElement>(".nav-group")
      .forEach((d) => (d.open = false));
    menuToggle.setAttribute("aria-expanded", "false");
    $("#primary-nav").classList.remove("is-open");
  }
});
document.querySelectorAll<HTMLAnchorElement>("#primary-nav a").forEach((a) =>
  a.addEventListener("click", () => {
    document
      .querySelectorAll<HTMLDetailsElement>(".nav-group")
      .forEach((d) => (d.open = false));
    menuToggle.setAttribute("aria-expanded", "false");
    $("#primary-nav").classList.remove("is-open");
  }),
);

// Dismiss open navigation naturally, without hiding a focused menu unexpectedly.
const navGroups = [
  ...document.querySelectorAll<HTMLDetailsElement>(".nav-group"),
];
navGroups.forEach((group) =>
  group.addEventListener("toggle", () => {
    if (group.open)
      navGroups.forEach((other) => {
        if (other !== group) other.open = false;
      });
  }),
);
document.addEventListener("click", (e) => {
  if (e.target instanceof Element && !e.target.closest(".site-header")) {
    navGroups.forEach((group) => (group.open = false));
    menuToggle.setAttribute("aria-expanded", "false");
    $("#primary-nav").classList.remove("is-open");
  }
});
