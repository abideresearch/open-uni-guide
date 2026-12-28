# StudyBench · 名校公开课目录

**[浏览目录](https://open-uni-guide.pages.dev/) · [English](https://open-uni-guide.pages.dev/#lang=en) · [备用入口](https://studybench.ai.studio/) · [反馈失效链接](https://github.com/abideresearch/open-uni-guide/issues/new)**

A bilingual index of open courses, lectures, books and academic collections. Search in English or Chinese, use a course number, or start with a guided reading list. The directory runs from a single HTML file without dependencies.

从一门课开始，按学习顺序找到配套教材和进一步阅读。目录提供中英双语检索，课程以英文授课为主。无需本站账号。

| 学习路线 | Suggested starting point |
| --- | --- |
| [编程入门](https://open-uni-guide.pages.dev/#path=code) | Scratch → Python → CS50 → algorithms |
| [数学基础](https://open-uni-guide.pages.dev/#path=math) | University mathematics → calculus → linear algebra → statistics |
| [人工智能](https://open-uni-guide.pages.dev/#path=ai) | Elements of AI → mathematical foundations → language models |
| [文学经典](https://open-uni-guide.pages.dev/#path=books) | Literary theory → Dante → Cervantes → Shakespeare |
| [圣经研究](https://open-uni-guide.pages.dev/#path=bible) | Yale historical surveys → DTS courses → textual tools → church history |
| [论文写作](https://open-uni-guide.pages.dev/#path=research) | Argument → revision → citation → research collections |

## Coverage

| Courses | Lecture series | Books & notes | Collections | Total |
| ---: | ---: | ---: | ---: | ---: |
| 144 | 122 | 23 | 38 | **327** |

- 26 institutions and projects across 12 categories. The provider field identifies an academic connection or project. It does not imply endorsement or hosting.
- 171 entries lead to a non-YouTube site, including 25 with optional YouTube recordings. 156 have only a YouTube destination. [Hide YouTube](https://open-uni-guide.pages.dev/#direct=1) suppresses both primary and secondary video links.
- Availability, enrollment, access to full texts and embedded media vary by institution and network. Materials and videos can be from different terms. Student year labels have been removed because they were not official prerequisites.
- 书签只保存在当前浏览器与域名中。分享列表会携带检索词、筛选条件和学习路线，不会上传收藏。主站和备用站各自保存偏好。

## Maintenance

Open [index.html](index.html) directly. No build, API key, account or package manager is required. Only this file is needed at runtime.

1. Confirm the destination on the provider’s site. Check the actual subject, edition, available material and enrollment terms. Keep titles factual and write a short original summary in both languages.
2. Edit the JSON block with ID `catalog` inside `index.html`. Each item occupies one line for review. Use a new permanent numeric ID. Keep existing IDs stable for bookmarks and paths. Dictionaries and ordered path IDs live in `meta`.
3. Use `url` for the preferred HTTPS destination and optional `video` for a related YouTube recording. Set `signup` when registration is required. Do not count mirrors as additional entries.
4. Run `node check.mjs` with Node.js 20 or later. Update the table above from its output. The check validates data, link structure, duplicate URLs, bilingual fields, path references and script syntax. It does not verify live responses.
5. Test narrow and wide screens, both languages, a shared filter, empty results, bookmarks and pagination. Check that hiding YouTube leaves no YouTube anchors.
6. Keep the root entry point for Cloudflare Pages. For a direct upload, publish only `index.html`. Sync the same HTML into the StudyBench app, then check both public URLs after release. A Git commit alone does not verify either deployment.

## Curation notes

The December 2026 revision adds 52 entries and prioritizes 25 course pages over video-only links. Examples include [CS50P](https://cs50.harvard.edu/python/), [CS336](https://cs336.stanford.edu/), [Open Yale Courses](https://oyc.yale.edu/), [DTS Global Institute](https://courses.dts.edu/), [Harvard College Writing Center](https://writingcenter.fas.harvard.edu/pages/strategies-essay-writing) and [OpenIntro](https://www.openintro.org/book/ims/).

Earlier replacements are retained where appropriate. Berkeley’s SticiGui is a text, MIT 6.5840 is a changing course schedule, and Harvard Library provides a collections guide. When reporting a problem, include the title, link and observed behavior. Omit private account details.

## Attribution

An independent project by [Abide Research](https://github.com/abideresearch), inspired by the public course list at [free.uni](https://www.freeuni.tech/). No affiliation with the institutions listed. Linked materials remain subject to their providers’ terms. This repository contains a directory and does not redistribute the courses.
