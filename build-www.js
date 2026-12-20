// Script qui prépare le dossier www/ pour la compilation mobile native Capacitor (Android & iOS)
const fs = require("fs");
const path = require("path");

const wwwDir = path.join(__dirname, "www");
if (!fs.existsSync(wwwDir)) {
  fs.mkdirSync(wwwDir, { recursive: true });
}

const filesToCopy = [
  "index.html",
  "style.css",
  "words.js",
  "cloud-sync.js",
  "three.min.js",
  "asset-manager.js",
  "mission-system.js",
  "runner.js",
  "math-sudoku.js",
  "app.js",
  "manifest.json",
  "icon.svg",
  "sw.js",
  "privacy.html",
  "support.html"
];

filesToCopy.forEach((file) => {
  const src = path.join(__dirname, file);
  const dest = path.join(wwwDir, file);
  if (fs.existsSync(src)) {
    let content = fs.readFileSync(src, "utf8");
    // Dans le paquet natif Android/iOS, charger socket.io.min.js depuis le bundle client
    if (file === "index.html") {
      content = content.replace(
        '<script src="/socket.io/socket.io.js"></script>',
        '<script src="socket.io.min.js"></script>'
      );
    }
    fs.writeFileSync(dest, content, "utf8");
  }
});

// Copier les icônes PNG en binaire pour l'app native iOS/Android & le Home Screen iPhone
["apple-touch-icon.png", "icon-512.png"].forEach((binFile) => {
  const src = path.join(__dirname, binFile);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(wwwDir, binFile));
  }
});

// Copier le client Socket.IO dans www/ pour que l'APK Android et l'app iOS l'aient hors-ligne
const socketClientSrc = path.join(__dirname, "node_modules", "socket.io-client", "dist", "socket.io.min.js");
if (fs.existsSync(socketClientSrc)) {
  fs.copyFileSync(socketClientSrc, path.join(wwwDir, "socket.io.min.js"));
}

console.log("✅ Dossier www/ prêt pour Capacitor (iOS & Android) !");
