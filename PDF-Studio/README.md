# PDF-Studio

Open this folder directly in VS Code. Press F5 (Run and Debug) with Node.js 24 installed. No package installation required. Alternatively run node server.js and visit http://127.0.0.1:4193. Stop with Shift+F5 or Ctrl+C.

## Workflow

Try the sample, then add one or more PDFs. Click a thumbnail to enlarge it. Rotate, remove, or move pages. Use the Text button to stamp a short English label on a page. Apply range accepts 3,1-2 or 3-1. Undo restores the previous arrangement. Download saves the current visible arrangement. Split creates a ZIP with one PDF per page.

Normal output copies PDF pages with pdf-lib. Image compression uses PDF.js to render pages as JPEG and may increase file size. It removes selectable text and interactive content. Verify the result before sharing. The app is for ordinary unencrypted PDFs, not editing existing text, redaction, digital signatures, bookmarks or interactive forms. Documents and undo history are held only in tab memory. Uses PDF.js, pdf-lib and JSZip.

## Code tour

- server.js starts the local HTTP server.
- index.html and style.css define the responsive layout.
- app.js handles user actions and updates the page.
- vendor contains offline dependencies and license notices.
- .vscode/launch.json starts the server and opens the browser.

