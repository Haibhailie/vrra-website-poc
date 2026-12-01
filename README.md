# VRRA website proof of concept

A fast static homepage, searchable adoptable-rabbit directory, individual rabbit profiles, and a form-based staff editing demo. Built with strict TypeScript, HTML, and CSS. Vite compiles the site into static files; there is no production server or frontend framework dependency.

## Preview locally

Install Node.js 24 LTS (including npm) if it is not already available. In PowerShell:

```powershell
cd "C:\Users\Shanks\Desktop\Projects\VRRA Website"
npm ci
npm run dev
```

Open http://127.0.0.1:5173/ . Stop with Ctrl+C. Do not open index.html as a file: the site loads JSON and uses browser storage.

## What works

- Homepage with featured rabbits and adoption information.
- Live search across names, descriptions, sex, locations, and tags.
- Combined sex, location, and tag filters.
- Rabbit profiles with multiple photos and a selectable gallery.
- Staff directory with search and status filtering.
- Add/edit/remove profiles; name, sex, location, description, tags, and adoption status.
- JPEG/PNG/WebP uploads, resized to a maximum 1,400px long edge, with cover-photo selection and removal.
- Browser persistence through IndexedDB; JSON backup export/import, including uploaded photos.
- Available rabbits appear in the public demo; Draft, On hold, and Adopted stay in the staff directory.
- Mobile layouts, accessible labels, keyboard focus, empty states, and input validation.

## Staff demo walkthrough

1. Open **Staff demo** in the navigation.
2. Search for an existing bunny and choose **Edit**, or choose **Add a rabbit**.
3. Enter the details. Separate tags with commas. Upload photos and choose a cover.
4. Use **Draft** while preparing a profile. To mark it Available, supply a location, description, and photo.
5. Choose **Save browser draft**. Visit **Meet the rabbits** to see the result.
6. Change the status to Adopted or On hold to remove the bunny from available listings while retaining its record.
7. Use **Export backup** to keep a copy. **Import backup** replaces this browser's list after confirmation.

## Important POC boundary

The staff page is a public demonstration, not an authenticated administration system. Edits persist only in that browser and origin. Clearing browser data, changing browser, or switching from localhost to GitHub Pages does not transfer edits. Export/import transfers them. The committed JSON is the initial dataset; an existing browser draft takes precedence until reset or import.

No changes are sent to WordPress, GitHub, or other visitors. The public preview in the same browser reflects local edits. Do not enter adopter/contact/private information. There are no account passwords, access tokens, or WordPress credentials in this repository.

To publish demo edits for everyone, a developer can replace `public/data/rabbits.json` with an exported backup and commit/push it. Uploaded photos are embedded as data URLs for portability in this small POC. For production, store photo files separately and use optimized sizes; the JSON approach is not intended for a large image library.

## Deploy to GitHub Pages

1. On GitHub, create a new repository, e.g. **vrra-website-poc**, under the desired user or organization. Choose Public for GitHub Free. Leave README, license, and .gitignore unchecked because this folder already contains the project files.
2. Copy the repository HTTPS URL. In PowerShell, replace YOUR-ACCOUNT with your GitHub account or organization:

```powershell
cd "C:\Users\Shanks\Desktop\Projects\VRRA Website"
git add .
git commit -m "Initial VRRA proof of concept"
git remote add origin https://github.com/YOUR-ACCOUNT/vrra-website-poc.git
git push -u origin main
```

Git may open its normal GitHub sign-in flow. If you already added origin, use `git remote set-url origin ...` instead of adding it again.

3. In GitHub, open **Settings → Pages**. Under **Build and deployment → Source**, select **GitHub Actions**. The included `.github/workflows/pages.yml` checks types, runs tests, builds, and deploys `dist/` on pushes to main. If the first run happened before Pages was enabled, rerun it from the Actions tab.
4. Wait for deployment; GitHub says it can take up to 10 minutes. The site will be at `https://YOUR-ACCOUNT.github.io/vrra-website-poc/`.
5. Open both the homepage and `#/rabbits`, and try the Staff demo. Hash routes and relative asset URLs support project repositories without server rewrite rules.

Publish the built `dist/` artifact, not the TypeScript source. Vite uses relative asset paths so repository names do not need to be hardcoded. No custom domain or changes to vrra.org are needed for the POC.

Official instructions: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site

## Making staff edits shared (next milestone)

The UI is intentionally separated from persistence. `readLocal` / `saveLocal` in `src/storage.ts` are the demo storage adapter. Replace those with an authenticated content service for production, keeping the same editing workflow.

A production implementation needs staff sign-in, server-enforced editing permissions, shared rabbit records, image storage, revision history, and conflict handling. Public visitors should read only published/available fields. Adoption applications and private contact data should remain separate. GitHub Pages can continue hosting the public frontend while that service handles writes; static hosting alone cannot provide it. Never embed a shared GitHub token or service admin key in the frontend.

## Sample content

11 historical rabbit profiles and their photos were copied from the earlier VRRA legacy import on November 30, 2026. They are sample content, not a fresh availability check. The top banner and profile notices make that explicit. Content and photos remain VRRA's; this repository does not grant third parties reuse rights. The site requests fonts from Google Fonts, with system fallbacks.

## Checks

```powershell
npm run typecheck
npm test
npm run build
npm run preview
```

Tests cover seed-data/image integrity, status visibility, combined searching/filtering, import validation, and unsafe photo rejection. For UI changes, also check desktop/mobile and add/edit/save/reload/status-change flows in a browser.


## TypeScript project layout

- `src/types.ts`: rabbit records, adoption statuses, sex values, and filter contracts.
- `src/model.ts`: runtime validation of imported/loaded data and search/filter logic.
- `src/storage.ts`: IndexedDB adapter; replace this for authenticated shared persistence.
- `src/dom.ts`: typed required/optional DOM lookups.
- `src/app.ts`: rendering, routing, forms, image handling, and interactions.
- `public/`: rabbit JSON and sample photos copied unchanged into the build.
- `tests/model.test.ts`: domain checks executed with tsx.
- `dist/`: generated production website (ignored by Git).

TypeScript does not replace runtime validation: imported JSON and browser-stored content are treated as unknown until validated. No Supabase account or credentials are needed for this browser-only POC. The IndexedDB name and record shape were preserved, so previous browser edits on the same origin remain compatible. A different preview port is a different origin; use export/import if switching ports.

`npm run preview` normally serves the production build at http://127.0.0.1:4173/. The build uses relative URLs to support GitHub Pages repository subpaths.


## Staging branding reference

The POC uses the logo, hero photograph, homepage wording, navigation labels, contact details, and blue palette from https://sub2.vrra.org/vrra/ (reviewed November 30, 2026). Original logo and hero assets are stored locally in `public/assets/brand/`. Fonts match staging: Crimson Text and Plus Jakarta Sans. The footer adoption mail link matches its displayed email address.

Adoptable Rabbits opens the local POC directory. Other public navigation links open explicit demo placeholder screens; those pages have not been migrated. Staff demo remains accessible from the separate preview notice. The events calendar and Instagram feed are not reproduced in this POC.

## Seasonal demo presentation

The seasonal theme tokens at the end of `styles.css` control the evergreen, cranberry, cream, and gold palette. Homepage copy, logo, and rabbit records remain unchanged. The homepage adoption section uses a static three-card grid. Only the main hero rotates photos, with a soft crossfade and horizontal drift, previous/next and pause controls, and reduced-motion support. Unbuilt site pages use `#/demo/...` routes rather than sending visitors to staging. Staff demo includes an intentionally empty WordPress benefits section.
