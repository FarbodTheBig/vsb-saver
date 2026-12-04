# VSB Saver

A Chrome extension that lets York University students save, name, and reload their Visual Schedule Builder (VSB) schedules in one click.

> VSB Saver is an independent student project and is not affiliated with or endorsed by York University.

---

## Progress

| Phase | Focus | Status |
|---|---|---|
| 0 | Research and setup | ✅ Complete |
| 1 | First working extension | Up next |

*This README grows as each phase is completed.*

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

## Dev log

**2026-12-03:** Phase 0 complete. Repository set up and VSB URL format documented.
