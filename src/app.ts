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
let carouselCleanup: (() => void) | undefined;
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
  return `<section class="staging-hero" aria-label="VRRA homepage slideshow"><div class="hero-slides" aria-hidden="true">${slides.map((s, i) => `<img class="hero-slide ${i === 0 ? "is-active" : ""}" src="${esc(s.src)}" alt="" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>`).join("")}</div><div class="christmas-lights" aria-hidden="true"></div><img class="christmas-tree" src="assets/brand/christmas-tree.svg" alt="" aria-hidden="true"><div class="wrap hero-content"><h1>Vancouver Rabbit<br>Rescue &amp; Advocacy</h1><h2>Rescue, Shelter and<br>Adopt Rabbits as House Pets</h2><p>Participate in our animal-saving mission and help us continue creating a better tomorrow for our rescues.</p><div class="hero-actions"><a class="button" href="#/rabbits">Adoptable Rabbits</a><a class="scroll-more" href="#how-it-works">Scroll More ↓</a></div><div class="hero-controls" role="group" aria-label="Hero slideshow controls"><button id="hero-prev" aria-label="Previous hero photo">←</button><span id="hero-count">1 / ${slides.length}</span><button id="hero-next" aria-label="Next hero photo">→</button><button id="hero-pause">Pause slideshow</button></div></div></section><section class="wrap section" id="how-it-works"><h2 class="center-heading">6 Ways to help Rabbits</h2><div class="help-grid"><article><h3><a href="#/rabbits">1. Adopt</a></h3><p>Adopting a homeless animal means not only giving them a new life, but also freeing up space for another rabbit in need. So many rabbits are waiting at rescues for homes they all deserve!</p></article><article><h3><a href="#/demo/store">2. Support</a></h3><p>Like, share, attend, and discuss! Spread the word and shop our VRRA store—every penny goes to the rabbits.</p></article><article><h3><a href="#/demo/volunteer-foster">3. Foster</a></h3><p>Fostering saves lives and is very rewarding! Foster families help rabbits become more adoptable by providing positive environments and reducing shelter stress.</p></article><article><h3><a href="#/demo/volunteer-foster">4. Volunteer</a></h3><p>Fundraising, cage cleaning, social media, admin, communications, event planning—admin… everyone has a skill or talent rabbits can benefit from!</p></article><article><h3><a href="#/demo/donate">5. Donate</a></h3><p>Rescuing animals isn’t cheap. From feed to vet costs, there’s all kinds of expenses to cover. Every little bit helps a lot!</p></article><article><h3><a href="#/demo/rescue/surrenders-feral-rabbits">6. Surrenders and Feral Rabbits</a></h3><p>Some rabbits are surrendered by owners or abandoned outdoors, where they can’t survive on their own. VRRA helps rescue and care for these rabbits.</p></article></div></section><section class="adoption-section"><div class="wrap section"><div class="section-head"><h2>Rabbits for adoption</h2><a class="button" href="#/rabbits">Adoptable Rabbits</a></div><div class="rabbit-carousel" role="region" aria-roledescription="carousel" aria-label="Adoptable rabbits"><div class="carousel-controls"><button class="button secondary" id="previous-rabbit" aria-label="Previous rabbits">←</button><button class="button secondary" id="pause-rabbits">Pause slideshow</button><button class="button secondary" id="next-rabbit" aria-label="Next rabbits">→</button></div><div class="rabbit-track" id="rabbit-track" tabindex="0" aria-label="Rabbit profiles; scroll to explore">${available.map(card).join("") || "<p>No available rabbits in this demo.</p>"}</div></div></div></section><section class="wrap section donation-section"><h2>Help Us Help Them</h2><p>Your donation provides food, shelter, and medical care for rabbits in need. Every dollar makes a difference.<br>Give today and be a part of their rescue story.</p><a class="button" href="#/demo/donate">DONATE</a></section>`;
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
  return `<section class="wrap section">${staffTabs(true)}<h1 class="benefits-title">Benefits of switching over from WordPress</h1><div class="benefits-panel" aria-label="Benefits content"></div></section>`;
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
    const pause = $<HTMLButtonElement>("#hero-pause");
    const update = () => {
      pause.textContent = paused ? "Play slideshow" : "Pause slideshow";
    };
    const show = (direction: number) => {
      slides[index]?.classList.remove("is-active");
      index = (index + direction + slides.length) % slides.length;
      slides[index]?.classList.add("is-active");
      $("#hero-count").textContent = `${index + 1} / ${slides.length}`;
    };
    const stop = () => {
      paused = true;
      update();
    };
    $("#hero-prev").onclick = () => {
      stop();
      show(-1);
    };
    $("#hero-next").onclick = () => {
      stop();
      show(1);
    };
    pause.onclick = () => {
      paused = !paused;
      update();
    };
    hero
      .querySelectorAll("a")
      .forEach((a) => a.addEventListener("focus", stop));
    const onMotion = () => {
      if (motion.matches) stop();
    };
    motion.addEventListener("change", onMotion);
    const timer = setInterval(() => {
      if (!paused && !document.hidden) show(1);
    }, 6500);
    heroCleanup = () => {
      clearInterval(timer);
      motion.removeEventListener("change", onMotion);
    };
    update();
  }

  const track = optional<HTMLElement>("#rabbit-track");
  if (track) {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let paused = motion.matches;
    const pause = $<HTMLButtonElement>("#pause-rabbits");
    const update = () => {
      pause.textContent = paused ? "Play slideshow" : "Pause slideshow";
    };
    const advance = (direction: number) => {
      const card = track.querySelector<HTMLElement>(".rabbit-card");
      if (!card) return;
      const step = card.getBoundingClientRect().width + 24;
      const end = track.scrollWidth - track.clientWidth;
      const target =
        direction > 0 && track.scrollLeft >= end - 4
          ? 0
          : direction < 0 && track.scrollLeft <= 4
            ? end
            : track.scrollLeft + direction * step;
      track.scrollTo({
        left: target,
        behavior: motion.matches ? "instant" : "smooth",
      });
    };
    const stop = () => {
      paused = true;
      update();
    };
    $("#previous-rabbit").onclick = () => {
      stop();
      advance(-1);
    };
    $("#next-rabbit").onclick = () => {
      stop();
      advance(1);
    };
    pause.onclick = () => {
      paused = !paused;
      update();
    };
    track.addEventListener("focusin", stop);
    track.addEventListener("pointerdown", stop);
    const motionChange = () => {
      if (motion.matches) stop();
    };
    motion.addEventListener("change", motionChange);
    const timer = setInterval(() => {
      if (
        !paused &&
        !document.hidden &&
        !track.matches(":hover") &&
        !track.contains(document.activeElement)
      )
        advance(1);
    }, 5000);
    carouselCleanup = () => {
      clearInterval(timer);
      motion.removeEventListener("change", motionChange);
    };
    update();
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
  carouselCleanup?.();
  carouselCleanup = undefined;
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
