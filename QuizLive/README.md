# QuizLive

Open this folder in VS Code. Press F5 or run node server.js and visit http://127.0.0.1:4196. Node.js 24, no package install. Use Shift+F5 or Ctrl+C to stop. Run node --test before launching to verify the game rules.

1. Try sample or create a quiz with up to 50 questions. Each has four unique options. Save quiz locally keeps one editable draft in the host browser and replaces the previous draft.
2. Create a room and click Open a player tab for each test participant. Join before the host starts. Up to 60 players per room.
3. For phones, enable Wi-Fi play before creating the room. Use a trusted network, choose the laptop's Wi-Fi IPv4 address and scan the QR or enter its address. Allow incoming port 4197 on private networks if prompted. Public/guest networks may isolate clients. HTTP is unencrypted. Use nicknames only.
4. Start the game. The server gives 500 points for a correct answer plus up to 500 for speed. Wrong or missed answers score zero. Answers lock immediately. Results appear when everyone answers, time expires or the host reveals the answer.
5. Advance through all questions, finish and download the leaderboard CSV before closing the room. Refresh keeps the session in that tab. A player leaving stays on the board. Rooms expire in three hours or when the server stops.

game.js handles timing, answer validation and scoring. server.js provides the HTTP API and optional LAN listener. app.mjs renders the editor and checks the room every 750 ms. QRCode is bundled from qrcode-terminal with its license.
