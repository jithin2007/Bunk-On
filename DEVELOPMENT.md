# Bunk On

Attendance calculator for CHRIST (Deemed to be University) students. React, TypeScript, Tailwind, no backend.

## Run

    npm install
    npm run dev          # local development
    npm test             # calculation engine and report parser
    npm run build        # website + PWA into dist/
    npm run build:single # one-page build into dist-single/ (also needs public/ocr beside it)

Check the parser against a real report without committing it:

    REPORT=/path/to/report.pdf npx vitest run scripts/check-sample.test.ts --disable-console-intercept

## Deploy

Upload the contents of `dist/` to any static HTTPS host (Netlify, Vercel, Cloudflare Pages, GitHub Pages).
HTTPS is needed for "Add to Home Screen" and offline use.

## Layout

| Path | What it does |
|---|---|
| src/lib/attendance.ts | Rules and maths: 75% per course, 85% overall, bunks, forms, projections |
| src/lib/reportParser.ts | Knowledge Pro table parser (text layer and OCR share it) |
| src/lib/pdf.ts, ocr.ts | In-browser PDF reading and OCR fallback |
| src/state.ts | Data shape for courses and forms, validation |
| src/components/Flow.tsx | Overall / course-wise flow: target, forms, number check, result, estimate |
| src/components/ | Other screens |

## Rule interpretations to confirm

- Blue forms are simulated only if regular attendance is strictly above 75% and the figure after yellow forms is below 85%.
- If only yellow forms lift someone above 75%, blue forms are not applied and the app says to ask the class teacher.
- Every listed course gets the 75% MSE check, including practicals.
- One form (yellow or blue) is one period. Form credits never exceed the classes already missed.
- The headline bunk number includes forms that qualify; the figure without forms is shown beside it.
- Custom targets change the bunk maths only. Eligibility tags still use 75% (course) and 85% (overall).

Real reports must not be committed: they contain names and register numbers.
