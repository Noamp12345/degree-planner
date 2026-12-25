# Degree Planner

**[▶ Open the live app](https://noamp12345.github.io/degree-planner/)** · [Electrical & Computer Engineering edition](https://noamp12345.github.io/bgu-ee/)

A web app that helps students of any programme plan their degree: load the yearbook PDF (or type the courses in), then see what blocks what, plan the semesters and track the average.

![Semester board with the prerequisite path of a course, demo data](screenshot.png)

## Features

- **Prerequisite map** – the full chain that leads to each course, with missing or badly ordered requirements highlighted.
- **Semester planner** – drag and drop between semesters, a sandbox for comparing two drafts, and suggestions for what to take next.
- **Grades and credits** – current and expected weighted average, target average, pass/fail courses, import of a grade sheet from text, PDF or screenshot.
- **Timetable builder** (BGU) – upload the course-schedule report and get a weekly schedule for the planned courses, with as few clashes as possible.
- **Works everywhere** – Hebrew right-to-left interface, desktop and phone, installable as an app (PWA), dark mode.

## Under the hood

- Plain **JavaScript, HTML and CSS**: no framework and no backend, hosted on GitHub Pages.
- **Client-side document processing**: PDF text is read with pdf.js and parsed by its position on the page; images go through OCR in the browser.
- **Timetable search**: backtracking over lecture and exercise groups, ranking results by clashes, gaps, free days and early mornings.
- **Sync without a server**: Google sign-in, with each user's data kept in a hidden app folder of their own Google Drive.
- **Privacy first**: grades stay in the browser or in the user's own Drive. An optional copy-and-paste step with an AI assistant sends only what the user chooses to share.

> A planning aid, not an official document. Verify every academic decision with the department. Automatic yearbook reading follows the table layout used at BGU; check the result and fix it by hand where needed.

---

<div dir="rtl">

## בעברית

כלי חינמי לסטודנטים מכל תוכנית לימודים.

1. פותחים את [האתר](https://noamp12345.github.io/degree-planner/). התחברות עם Google לא חובה.
2. טוענים את ה-PDF של השנתון או ממלאים ידנית, ובודקים את הטבלה.
3. מייבאים גיליון ציונים או מוסיפים קורסים.

**פרטיות:** אין שרת. הנתונים נשמרים בדפדפן שלכם, ואם התחברתם גם ב-Google Drive שלכם. [מדיניות הפרטיות](https://noamp12345.github.io/degree-planner/privacy.html) · יצירת קשר: bgu.degree.planner.help@gmail.com

© NP

</div>
