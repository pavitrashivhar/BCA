# PortfolioPilot

Open the VCA project folder in VS Code and press F5. Requires Node.js 18+ and no dependencies.
Alternatively run node server.js and visit http://127.0.0.1:4173. Stop with Ctrl+C.
Run node --test to check import and HTML generation.

## Build your portfolio

1. Replace the fictional sample in Profile or import a GitHub username. Import requires internet, reads up to 100 recently updated public repositories, skips forks and archives, and initially displays up to six. GitHub may temporarily rate-limit requests.
2. Verify your headline and skills. Add your email only if you want it public. Use Projects to add, edit, reorder or hide entries. Only HTTP(S) links are included.
3. Choose a template and accent under Design. Review desktop and mobile previews.
4. Export HTML. Save the downloaded index.html in a separate folder, never over the editor's index.html. Open the download directly or publish it as a static site.

One draft is stored in the current browser's local storage. Reset replaces it with the sample. Export is a standalone website, not an editable backup. No account or API key required.

## Source guide

- server.js serves only the four editor assets on localhost.
- index.html and style.css define the editor layout.
- app.js manages form controls, local storage, preview and download.
- portfolio.js imports GitHub data and builds escaped HTML for both preview and export.
- portfolio.test.js uses simulated GitHub responses for offline tests.
