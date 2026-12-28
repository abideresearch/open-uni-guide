# Open University Guide · 开放大学课程指南

A bilingual (中文 / English) directory of free open courses, lecture series, books, and libraries from leading universities. Built as one self-contained `index.html` so it can open inside WeChat and on phones without external CDNs, fonts, or scripts.

Live site: https://open-uni-guide.pages.dev

## What is included

- **275** entries: 113 courses, 134 additional lecture series, and 28 library / book collections
- **12** universities: MIT, Stanford, Harvard, Yale, Oxford, Cambridge, Princeton, UC Berkeley, Caltech, ETH Zurich, Imperial College London, Carnegie Mellon
- **7** subjects: computer science, AI, maths, physics, business and money, biology and mind, history and ideas
- **46** courses also list four topic highlights from the source shelf notes
- Access labels: **94** direct university or course sites, **181** YouTube links marked as needing cross-border access in mainland China

There is no follow gate. Every item opens with one click. A **中文 / EN** switch sits in the sticky header. The page starts in Chinese unless a previous choice is saved in `localStorage`.

## Link notes

Five source URLs were dead when checked on 28 Dec 2026 and were replaced with working official pages:

| Original | Replacement |
| --- | --- |
| MIT OCW 14.01 Fall 2018 microeconomics (404) | https://ocw.mit.edu/courses/14-01-principles-of-microeconomics-fall-2023/ |
| Harvard Library digital collections (404) | https://library.harvard.edu/collections |
| Berkeley “Geometry and calculus” playlist (removed) | https://math.berkeley.edu/~hutching/teach/53videos.html |
| Berkeley “Statistics for business” playlist (removed) | https://www.stat.berkeley.edu/users/stark/SticiGui/Text/index.htm |
| MIT “Distributed systems, 2015” playlist (removed) | https://pdos.csail.mit.edu/6.824/schedule.html |

Some official sites (Caltech Feynman Lectures, MIT Press Direct, Cambridge DAMTP) answer automated checks with a bot challenge or 403. Those pages are still the official destinations.

## Credit

Course and library links point to the official public pages of MIT, Stanford, Harvard, Yale, Oxford, Cambridge, Princeton, UC Berkeley, Caltech, ETH Zurich, Imperial, Carnegie Mellon, and related university course sites.

This is an independent, non-affiliated open-courseware directory inspired by the public course list published by free.uni. The page design and wording are original. This site does not host course files.

## Deploy

Static file only. On Cloudflare Pages, use no build command and publish the repository root.
