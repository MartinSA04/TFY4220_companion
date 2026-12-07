# Module rewrites

Every module in this guide is to be rewritten from a blank page, the way TFE4146 module 01
«Energibånd og ladningsbærere» was rewritten in October 2026. The old modules read like
encyclopedia articles: they went straight through the topic and stated things instead of
explaining them. Editing them sentence by sentence did not fix that. This file tracks which
modules have been rewritten and which remain.

## How a rewrite is done

Follow `WRITING.md` §9 in the framework repo (with §2, how a module teaches): start from a blank
page, build intuition before the math with sims and figures designed alongside the text, have an
independent agent review the draft, and show the maintainer the new module side by side with the
current one. Nothing is committed until the maintainer approves it.

Statuses: **to rewrite**, **in review** (a draft exists outside this repo and is with the
maintainer), **rewritten** (approved and committed).

## Status

| Module | Status | Notes |
|---|---|---|
| 01 Krystallgitter, basis og symmetri | rewritten | Now «Krystallstruktur» (Kittel ch. 1), with the old 02 «Tettpakking, krystallstrukturer og Miller-indekser» merged in as the approved restructure; same URL. The old 02 page is gone, and the files after it were renumbered down by one (2026-11-29) to match the numbers the site shows. |
| 02 Diffraksjon og det resiproke gitteret | rewritten | Scope = lectures 3–4: Bragg, Q = k_f − k_i, the reciprocal lattice, Q = G, the density as a Fourier series and the crystal as a convolution. |
| 03 Ewald-kulen, strukturfaktoren og Brillouin-soner | rewritten | Now «… og Brillouin-sonen»; same URL. Scope = lectures 5–6: the Ewald sphere, the three methods, the structure factor and form factor, bcc/fcc extinctions, CsCl and ZnS, the Brillouin zone in 1D, 2D and 3D. Ring-ratio indexing and `pulver-kubisk` dropped (the XRD lab page covers indexing). |
| 04 Krystallbinding | rewritten | Scope = lecture 6 pp. 3–6 and lecture 7: van der Waals, Lennard-Jones, the sum over an fcc crystal with its minimum (R₀ = 1,09σ), NaCl and the Madelung constant, covalent, metallic and hydrogen bonds, atomic radii. New exam entry 2008-des for its Born–Landé task. `madelung` replaced by `madelung-kube`. |
| 05 Gittersvingninger og fononer | rewritten | Tag «Uke 37–38 · Kittel kap. 4». Scope = lectures 7–8, the ParticleDisplacements slides, Exercises 5 and 11 task 3: Kittel ch. 4 without the mean-square amplitude, with neutron scattering and force constants from a measured curve at the book’s depth. `kjede` replaced by `kjede-bolge`, `bolgepakke` and `to-atomtyper`. |
| 06 Fononer og varmekapasitet | rewritten | Now «Termiske egenskaper»; same URL. Pilot for desktop-first sims and figures (WRITING §8.2): sims side by side on a computer, stacked on a phone; figures 600 px wide. Scope = all of Kittel ch. 5: heat capacity as lecture 9 and the 14.10 recap took it, thermal expansion and conductivity (only listed in the recap; Umklapp in Exercise 9) at the book’s depth. `varmekapasitet` and `umklapp` replaced by `ring-svingninger`, `debye-kule`, `atompar` and `fononkollisjon`. |
| 07 Den frie elektrongassen | rewritten | Tag «Uke 39 · Kittel kap. 6». Scope = lectures 10–11 (Drude, then Sommerfeld), the recap slides and Exercises 8, 9 and 11; Kittel ch. 6 at the book’s depth for C = γT + AT³, the shifted Fermi sphere and Matthiessen’s rule. Electron Umklapp, cyclotron motion, the thermal effective mass and heavy fermions left out. `fermi-dirac` replaced by `drude-gass`, `fermi-kule` and `fermi-strom`. |
| 08 Energibånd | rewritten | Tag «Uke 40 og 43 · Kittel kap. 7». Scope = lectures 12–13 and the first half of 16 (with the 3D band-structure slides) and Exercises 9 task 4, 10 and 11 task 2: Kittel ch. 7, with the gap 2|U| from the two-wave central equation as Exercise 10 derives it. Kronig–Penney (never lectured, exercised or examined) at the book’s depth; complex wavevectors in the gap, the near-boundary expansion and the ring proof of Bloch’s theorem left out. `energibaand` replaced by `elektronbolge`, `kronig-penney` and `fylte-baand`. |
| 09 Halvledere | rewritten | New module (Kittel ch. 8 up to Superlattices; lectures 16–19, recap 24, exam practice 25), approved round 1. Tag «Uke 43–44 · Kittel kap. 8». Thermoelectric effects (never lectured or examined) at the book’s depth; semimetals stay in 08. Sims `lys-gap`, `elektron-i-baand`, `hull`, `egenledning`, `donorer`. |
| 10 Fermi-flater | rewritten | New module (Kittel ch. 9 up to «Electron orbits»; lectures 19 pp. 4–7 and 20 pp. 1–2, the slide deck «Fermi surfaces», recap 24), approved round 2. Tag «Uke 44–45 · Kittel kap. 9». All of ch. 9 before «Electron orbits» is in, also what the lectures skipped (aluminium, beryllium and magnesium, zones 2 and 3, Harrison); Kittel eqs. (1)–(2) and the 1D zone schemes stay in 08. Sims `fermi-sirkel`, `svakt-potensial`. |
| 11 Diamagnetisme og paramagnetisme | rewritten | New module (Kittel ch. 11 as lectured: lecture 20 pp. 3–5, lecture 21 pp. 1–4, recap in lecture 25; the syllabus gives ch. 10–12 as «some content, see lecture notes»). Tag «Uke 45 · Kittel kap. 11», part «Del IV: Noen avsluttende emner». Sims `momenter-i-felt`, `hunds-regler`, `indusert-moment`, `spinnbaand`; one exam task, 2016-mai 2.10 (none on ch. 11 in 2019–2025). Approved round 1. Ch. 12 is next as its own module, then ch. 10 and Bose–Einstein condensation. |
| 12 Ferromagnetisme og antiferromagnetisme | rewritten | New module (Kittel ch. 12 as lectured: lecture 21 p. 5, lecture 22 pp. 1–3, recap in lecture 25; the syllabus gives ch. 10–12 as «some content, see lecture notes»). Tag «Uke 45–46 · Kittel kap. 12», part «Del IV: Noen avsluttende emner». Sims `to-elektroner`, `spinngitter`, `middelfelt`, `spinnbolge`; one figure; one exam task, 2018-mai introductory question d (the only magnetism task in 2015–2025). Approved round 1. Ch. 10 (superconductivity) and Bose–Einstein condensation are next. |
| 13 Superledning | rewritten | New module (Kittel ch. 10 as lectured: lecture 22 pp. 4–6, lecture 23 pp. 1–2; the syllabus gives ch. 10–12 as «some content, see lecture notes»). Tag «Uke 46 · Kittel kap. 10», part «Del IV: Noen avsluttende emner». Sims `meissner`, `elektron-gitter`, `fase-ring`, `type-i-ii`; three figures; no exam task (none in the 2008–2025 papers). Bose–Einstein condensation (lecture 23 pp. 3–5, «not found in the book» in the syllabus) is next, as its own module. |
| 14 Bose-Einstein-kondensasjon | rewritten | New module (lecture 23 pp. 3–5; the syllabus lists «Introduction to Bose-Einstein condensation» under «Not found in the book», so the lecture notes set the scope). Tag «Uke 46», part «Del IV: Noen avsluttende emner». Sims `bolgepakker`, `kondensat`; one figure; no exam task (none in the 2008–2025 papers). |
| 91 Røntgendiffraksjon (XRD) | to rewrite | Lab page: follows the handout; rewrite after the modules it draws on. |
| 92 Infrarød spektroskopi (FTIR) | to rewrite | Lab page, as 91. |
| 93 Elektronmikroskopi (TEM) | to rewrite | Lab page, as 91. |
