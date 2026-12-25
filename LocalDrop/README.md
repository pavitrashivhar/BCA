# LocalDrop

Open this folder directly in VS Code. Press F5 (Run and Debug) with Node.js 24 installed. No package installation required. Alternatively run node server.js and visit http://127.0.0.1:4191. Stop with Shift+F5 or Ctrl+C.

## Pairing

Press Start sharing. If prompted, allow Node on private networks only. Choose your Wi-Fi IPv4 address if more than one appears. Scan the QR with a second device or enter the displayed URL including its fragment. Both devices must be on the same trusted LAN with device isolation off. The host uses 4191, sharing uses 4194. No cloud service.

Select files and press Send. The other device sees updates every two seconds. Download before stopping. Files stay in server RAM for up to 30 minutes. Restarting or stopping clears them. Closing the tab alone does not stop the server. Only the host can remove files. Do not share secrets over HTTP or open unfamiliar files. QR encoder from qrcode-terminal.

## Code tour

- server.js starts the local HTTP server.
- index.html and style.css define the responsive layout.
- app.js handles user actions and updates the page.
- vendor contains offline dependencies and license notices.
- .vscode/launch.json starts the server and opens the browser.

