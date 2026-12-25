# ResumeMatch

Open this folder directly in VS Code. Press F5 (Run and Debug) with Node.js 24 installed. No package installation required. Alternatively run node server.js and visit http://127.0.0.1:4192. Stop with Shift+F5 or Ctrl+C.

## Workflow

Choose Load example, then compare your own résumé with an internship description. Upload selectable-text PDF, DOCX or TXT, or paste text. Check imported text for missing columns and headers. Extra skills always count as requirements. Export the comparison as plain text or use Print to save as PDF.

skills.mjs defines the editable vocabulary and matching logic. Score = distinct matched skills divided by distinct required skills, rounded to a percentage. No AI, OCR, seniority assessment or ATS integration. Negations and context are not interpreted. Only add skills you can demonstrate. The app uses PDF.js and JSZip locally.

## Code tour

- server.js starts the local HTTP server.
- index.html and style.css define the responsive layout.
- app.js handles user actions and updates the page.
- vendor contains offline dependencies and license notices.
- .vscode/launch.json starts the server and opens the browser.

