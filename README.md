# VSB Saver
 
[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Install-red?logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/miihnbcieocjdmgkfefaclgammhjdeoj)
![Status](https://img.shields.io/badge/status-released-brightgreen)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Manifest](https://img.shields.io/badge/manifest-v3-blue)
 
A Chrome extension that lets York University students save, name, and reload their Visual Schedule Builder (VSB) schedules in one click.
 
> VSB Saver is an independent student project and is not affiliated with or endorsed by York University.
 
## Install
 
**[Get VSB Saver on the Chrome Web Store](https://chromewebstore.google.com/detail/miihnbcieocjdmgkfefaclgammhjdeoj)**
 
Works on desktop Chrome and Edge. Not available on iPhone or iPad, since mobile browsers don't support extensions.
 
## How to use
 
1. Build a schedule in VSB (lock any sections you want to keep)
2. Click **Save schedule** in the VSB Saver panel and give it a name
3. Later, click that name in the panel to restore the full schedule
4. When you leave a schedule (close the tab, or open a different schedule), it appears under **Recently closed** the next time you open VSB. Click it to bring it back
5. Use **✎** to rename a saved schedule, **×** to delete it, and **Clear** to empty the history
6. Click **−** to collapse the panel when it's in the way, and **+** to bring it back. The panel remembers your choice
 
Saved schedules stay in your browser after closing Chrome. If your Passport York session has expired, you'll be asked to log in first and then returned to the schedule.
 
---
 
## Progress
 
| Phase | Focus | Status |
|---|---|---|
| 0 | Research and setup | ✅ Complete |
| 1 | First working extension | ✅ Complete |
| 2 | Floating panel UI | ✅ Complete |
| 3 | Save and load schedules (MVP) | ✅ Complete |
| 4 | Automatic history | ✅ Complete |
| 5 | Manage schedules (delete, clear, rename) | ✅ Complete |
| 6 | Polish and security | ✅ Complete |
| 7 | Testing and release | ✅ Released |
 
---
 
## Run from source
 
For development or testing changes before they reach the store:
 
1. Clone this repository
2. Open `chrome://extensions` in Chrome
3. Turn on **Developer mode** (top right)
4. Click **Load unpacked** and select the project folder
5. Open [VSB](https://schedulebuilder.yorku.ca/vsb/) and log in with Passport York
 
The VSB Saver panel appears in the bottom-right corner.
 
## Project structure
 
```
vsb-saver/
├── manifest.json   Extension configuration
├── content.js      Script injected into VSB
├── styles.css      Panel styles
├── icons/          Extension icons (16, 48, 128 px)
├── PRIVACY.md      Privacy policy
└── README.md
```
 
---
 
## Phase 0: Research and setup
 
**Goal:** Understand how VSB stores a schedule before writing any code.
 
### What I did
 
- Created the repository
- Built test schedules in VSB and recorded how the URL changed after each action (adding a course, adding a second course, switching sections, locking a section)
- Reopened saved URLs in new tabs to confirm that schedules are restored
 
### What I found
 
**1. The whole schedule lives in the URL.**
Every change to a schedule updates the URL, and opening that URL later brings the full schedule back, even after the Passport York login times out.
 
**2. VSB never reloads the page.**
The URL updates in the background while the page stays put. Detecting changes will require watching the URL directly instead of waiting for page loads.
 
**3. Locked sections are saved too.**
Locking a section changes its `dropdown` value from `al` (any section) to `us_<ID>` (that exact section).
 
### VSB URL format
 
Base URL:
 
```
https://schedulebuilder.yorku.ca/vsb/criteria.jsp?<query string>
```
 
Schedule parameters (meanings inferred from observation):
 
| Parameter | Example | Meaning |
|---|---|---|
| `term` | `2026102119` | The full academic session (Fall/Winter) |
| `course_N_0` | `LE-EECS-3401-3.00-EN-` | Faculty, subject, number, credits, language |
| `cs_N_0` | `--2026070_R51X01--` | Internal offering ID(s) |
| `cpn_N_0` | `F` / `W` | Fall or Winter |
| `csn_N_0` | `A` | Section letter |
| `dropdown_N_0` | `al` / `us_<ID>` | Any section, or a locked section |
| `ig_N_0` | `0` | Likely an "ignore course" flag |
 
Courses are numbered by `N`, starting at `0`:
 
```
course_0_0   first course
course_1_0   second course
course_2_0   third course
```
 
All other parameters (`lang`, `sort`, `filters`, `cams`, `locs` and similar) are page display settings.
 
### What this means for the project
 
Saving the full page URL is enough to save a schedule completely. No parsing or server is needed for the core feature.
 
---
 
## Phase 1: First working extension
 
**Goal:** Get Chrome to load VSB Saver and run code on VSB, and only on VSB.
 
### What I did
 
- Wrote a minimal Manifest V3 `manifest.json`
- Added a content script, `content.js`, that logs the current page URL to the console
- Tested it on all sites first to confirm the script ran, then restricted it to VSB
 
### What I learned
 
- **Start small and expand.** Running the script on every site first proved the setup worked before narrowing it down.
- **Least privilege.** The script only runs on `https://schedulebuilder.yorku.ca/vsb/*`. Users see a much less alarming permission warning, and the extension can't read any other site.
- **Permissions are added only when needed.** `storage` is not requested yet because nothing uses it. It will be added in Phase 3.
- **Tagged logs.** Console messages start with `[VSB Saver]` so they stand out from VSB's own output.
 
---
 
## Phase 2: Floating panel UI
 
**Goal:** Add a clean, floating panel to VSB with a title, a Save button, and an empty list for saved schedules.
 
### What I did
 
- Injected a panel into the VSB page using DOM methods
- Pinned it to the bottom-right corner with `position: fixed` and a high `z-index` so it stays above VSB's interface
- Added a **Save schedule** button that currently logs the schedule URL
- Moved all styling from inline JavaScript into `styles.css`, injected through the manifest
- Wrapped the setup in a `createPanel()` function with a guard that prevents duplicate panels
 
### What I learned
 
- **Namespacing prevents style collisions.** Every id and class uses the `vsbs-` prefix, and every CSS selector starts with `#vsbs-panel`, so VSB's styles and mine never affect each other.
- **`textContent` over `innerHTML`.** All text is set with `textContent`, so user input such as schedule names can never be run as code. This protects against cross-site scripting (XSS).
- **Debugging CSS.** A one-letter mismatch between the id in the JavaScript (`vsbs-panel`) and the CSS selector (`vsb-panel`) stopped all styles from applying, with no error. I tracked it down by inspecting the element, checking the Styles pane, and ruling out the manifest before comparing the two files.
 
---
 
## Phase 3: Save and load schedules (MVP)
 
**Goal:** Save the current schedule under a name, list every saved schedule in the panel, and restore any of them with one click.
 
### What I did
 
- Added the `storage` permission, now that the code actually uses it
- Stored schedules in `chrome.storage.local` as an array of objects:
```
{ id, name, url, savedAt }
```
- Wrote a `renderList()` function that draws the saved list, used both on page load and after every save
- Made each list item load its schedule on click by navigating to its saved URL
- Handled edge cases: cancelled prompts, empty names, names with only spaces, and very long names
 
### What I learned
 
- **Storage is asynchronous.** `chrome.storage.local.get` returns its data through a callback, so every step that depends on the data has to happen inside that callback.
- **Read, modify, write.** Saving means fetching the current array, adding to it, and writing the whole array back. Writing to a single key would overwrite earlier saves.
- **Separate data from drawing.** `renderList()` only draws whatever array it is given, so loading and saving share the same display code.
- **Closures.** Each list item's click listener remembers its own schedule, so every item loads the right URL.
- **Guard clauses.** Bad input (cancel, blank names) is checked first with early returns, which keeps the main logic simple.
 
---
 
## Phase 4: Automatic history
 
**Goal:** Record every schedule change automatically, so earlier versions can be restored without saving them by hand.
 
### What I did
 
- Detected schedule changes by checking the URL once per second (polling)
- Stored each change in a separate `history` array in `chrome.storage.local`
- Added four rules to keep history useful:
  1. Skip schedules with no courses
  2. Skip an entry identical to the most recent one
  3. Store newest entries first
  4. Keep at most 50 entries (`MAX_HISTORY`)
- Built readable labels from the URL (for example `EECS 3401, EECS 2030`) using `URLSearchParams`
- Added **Saved** and **History** sections to the panel, with a scrollable history list and timestamps
 
### What I learned
 
- **Polling for silent changes.** VSB updates the URL with the History API, which fires no event, and content scripts can't hook into the page's own JavaScript. Checking `location.href` every second is simple and reliable.
- **Isolated worlds.** A content script shares the page's DOM but not its JavaScript. This is also why `chrome.storage` only works in the console after switching the context to the extension.
- **Data hygiene.** Without de-duplication and a size cap, history fills with noise and grows forever.
- **Avoiding magic numbers.** The history limit lives in a named constant instead of a bare `50` in the code.
- **Parsing instead of string hacking.** `new URL(url).searchParams` reads URL parameters cleanly, and the Phase 0 research made it possible to turn them into course labels.
 
> **Note:** this per-change history was replaced in Phase 7 by a simpler **Recently closed** list, after testing showed it was too noisy.
 
### Known behaviour
 
Opening an older history entry records it again at the top, the same way browser history counts a revisit. In this phase the same schedule could appear more than once; Phase 5 changed this so each schedule appears only once.
 
---
 
## Phase 5: Manage schedules
 
**Goal:** Let users clean up and organize their schedules from the panel, without touching the console.
 
### What I did
 
- Added a **×** button to delete a single saved schedule, with a confirmation
- Added a **Clear** button to empty the whole history, with a confirmation that saved schedules are not affected
- Added a **✎** button to rename a saved schedule, pre-filled with its current name
- Extracted the name checks into an `askForName()` helper shared by Save and Rename
- Made history **move revisited schedules to the top**, so each schedule appears only once
 
### What I learned
 
- **`.filter()` for removal.** Deleting and de-duplicating both work by keeping every item except the ones that match.
- **Delete by id, not by name.** Names can repeat; ids are unique.
- **Event bubbling.** Buttons inside a clickable list item need `event.stopPropagation()`, or one click triggers both the button and the item.
- **Passing a function vs calling it.** `addEventListener("click", clearHistory)` passes the function; adding `()` would run it immediately on page load.
- **DRY and refactoring.** Sharing one `askForName()` helper means the naming rules live in one place. After refactoring, I re-tested Save to make sure nothing broke (regression testing).
- **UX details.** Destructive actions ask first, red is reserved for delete, and confirmation messages say exactly what will and won't be lost.
 
---
 
## Phase 6: Polish and security
 
**Goal:** Make the extension safe and reliable enough to hand to other students, even when data is unexpected or damaged.
 
### What I did
 
- **Safe navigation:** all clicks go through one `openSchedule()` function that only opens URLs starting with the VSB address. A stored `javascript:` link is blocked instead of run.
- **Crash-proof labels:** `getScheduleLabel()` uses `try / catch` and falls back to "Schedule" if a URL is malformed or VSB changes its format.
- **Corrupted storage recovery:** a `cleanList()` helper turns non-array values into empty lists and drops invalid items. Saving or deleting writes the cleaned data back, so storage repairs itself.
- **Collapse button:** the panel can shrink to just its title, and the state is remembered across visits.
- **Refactor:** shared rendering code moved into `prepareList()`, `createItem()` and `createLabel()` helpers, with no change in behaviour.
 
### How I tested it
 
I planted bad data on purpose and checked that the extension held up:
 
| Planted data | Expected result |
|---|---|
| A saved item with a `javascript:` URL | Click is blocked with a warning |
| A history entry with an invalid URL | Shows as "Schedule"; the rest of the list still renders |
| `saved` set to a string, `history` to a number | Panel shows empty lists; Save repairs storage |
| A list mixing `null`, strings and a valid item | Only the valid item appears, named "Untitled" |
 
After every refactor, I re-ran the full set of features as a regression check.
 
### What I learned
 
- **Never trust stored data.** Anything read from storage is validated before it's used.
- **Choke points.** Having one function that navigates means one place to enforce the security rule.
- **`try / catch`** keeps one bad value from breaking an entire feature.
- **JavaScript quirks:** `typeof null` is `"object"`, so `null` must be checked separately, and `Array.isArray` is the reliable array check.
- **Separating behaviour from appearance.** JavaScript toggles a `vsbs-collapsed` class; CSS decides what collapsed looks like.
- **Optimistic UI.** The panel updates instantly on click and saves the state afterwards.
- **Refactoring removes duplication, not difference.** The two render functions share helpers but stay separate because their items really are different.
 
---
 
## Phase 7: Testing and release
 
**Goal:** Put VSB Saver in front of real students, fix what they find, and publish it on the Chrome Web Store.
 
### Release prep
 
- Set the version to `1.0.0` using semantic versioning (`MAJOR.MINOR.PATCH`)
- Added icons at 16, 48 and 128 px: a calendar with a bookmark ribbon, simplified to just the bookmark at 16 px where detail would blur
- Registered a Chrome Web Store developer account
 
### Friend testing
 
Several York students installed the unpacked extension and used it on their own schedules. Saving, loading, renaming, deleting and collapsing all worked reliably.
 
### Redesign: Recently closed
 
**The problem.** The Phase 4 history recorded every URL change. Switching a section, locking one, changing the sort order or ticking a filter all created a new entry, and many entries had identical labels. It was noisy and hard to use.
 
**The new design.** History now works like a browser's "Recently closed" tabs: it only keeps schedules you **left**.
 
1. While you work, one `current` value in storage is overwritten on every change. It is a single value, not a list, so nothing piles up.
2. When VSB opens, the previous visit's `current` schedule is moved into **Recently closed**, unless it's the same schedule already on screen (so refreshing adds nothing).
3. Reopening an entry removes it from the list, then loads it.
4. The list keeps at most 20 schedules.
 
**Why not save when the tab closes?** Browsers give a closing page almost no time, and storage writes are asynchronous, so a save at that moment can silently fail. Detecting the "close" on the *next* open never depends on a page that is shutting down.
 
### Built progressively
 
| Iteration | Change |
|---|---|
| 1 | Track the current schedule in one overwritten value instead of logging every change |
| 2 | Archive the previous schedule when VSB opens, and start tracking only after archiving |
| 3 | Reopening an entry removes it from the list (`createItem` now takes a click function) |
| 4 | Lower the cap to 20 and rename the section to "Recently closed" |
 
### What I learned
 
- **Reliable beats obvious.** Saving on tab close looks simplest but can lose data; recording continuously and archiving on the next open always works.
- **Order of async work matters.** Tracking must start *after* the previous schedule is archived, or it overwrites the very value being archived.
- **Functions as arguments.** `createItem(onOpen)` lets saved items and recently closed items share one builder but behave differently when clicked.
- **Real use beats assumptions.** A feature that seemed fine in my own testing turned out noisy once it held real schedules.
 
### Publishing to the Chrome Web Store
 
- Built a clean package containing only `manifest.json`, `content.js`, `styles.css` and `icons/`, with the manifest at the top level of the ZIP
- Wrote the store listing and four 1280×800 screenshots showing saving, reloading, Recently closed and the collapsed panel
- Justified each permission: `storage` for local data, and access to `schedulebuilder.yorku.ca/vsb/*` only, for the panel
- Disclosed locally stored schedule URLs as **web history** in the privacy form. Google requires disclosure even when data never leaves the device
- Published a [privacy policy](PRIVACY.md) describing exactly what is stored and where
- VSB needs a personal student login, so reviewers got written test instructions and a demo video instead of shared credentials
 
### What I learned from publishing
 
- **Ship only what runs.** Source control files and docs stay out of the store package.
- **Privacy disclosures are about handling, not just sending.** Local storage still counts.
- **Never share personal credentials, even to pass a review.** A demo video does the job safely.
- **Check which account details become public before publishing,** such as contact email and publisher information.
 
### Known limitation
 
There is a single `current` value, so with two VSB tabs open at once, only the most recently changed tab is remembered. Giving each tab its own key is a candidate for version `1.1.0`.
 
---
 
## Privacy
 
VSB Saver stores your saved schedules, your recently closed schedules and the panel's collapsed state in your browser only. Nothing is sent to any server. See the full [privacy policy](PRIVACY.md).
 
## Feedback and support
 
Found a bug or have an idea? [Open an issue](https://github.com/FarbodTheBig/vsb-saver/issues) or use the Support tab on the [store page](https://chromewebstore.google.com/detail/miihnbcieocjdmgkfefaclgammhjdeoj).
 
## Ideas for future versions
 
- Track each VSB tab separately, so two open tabs don't overwrite each other
- Show section letters and locks in labels, such as `EECS 3401 A 🔒`
- Keep open VSB tabs in sync when data changes
- Publish on Microsoft Edge Add-ons
 
---
 
## Dev log
 
**2026-12-03:** Phase 0 complete. Repository set up and VSB URL format documented.
 
**2026-12-03:** Phases 1 and 2 complete. Extension runs only on VSB and shows a styled floating panel with a Save button.
 
**2026-12-04:** Phase 3 complete. MVP working: schedules can be saved by name, persist across browser restarts, and reload in one click.
 
**2026-12-04:** Phase 4 complete. Schedule changes are recorded automatically in a capped, de-duplicated history with readable course labels.
 
**2026-12-04:** Phase 5 complete. Saved schedules can be renamed and deleted, history can be cleared, and revisited schedules move to the top.
 
**2026-12-04:** Phase 6 complete. Added URL validation, crash-proof labels, corrupted-storage recovery, a collapsible panel, and a rendering refactor.
 
**2026-12-04:** Version 1.0.0 prepared with icons. Friend testing went smoothly.
 
**2026-12-06:** Replaced the per-change history with a simpler Recently closed list.
 
**2026-12-07:** Version 1.0.0 published on the Chrome Web Store. 🚀
 