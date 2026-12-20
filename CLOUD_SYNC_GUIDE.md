# ☁️ Guide Sauvegarde Cloud & Google Sign-In — KalimaPlay

KalimaPlay intègre un système de **sauvegarde cloud multiplateforme** (iPhone, Android et Web) pour que vos **pièces, personnages débloqués, hoverboards, records Subway Runner et victoires Math Sudoku** ne soient **jamais perdus**, même après une réinstallation ou un changement de téléphone.

> **Pourquoi Google Sign-In + Cloud Sync plutôt que Google Play Games seul ?**  
> *Google Play Games* ne fonctionne que sur **Android**. Avec **Google Sign-In + PostgreSQL**, votre progression est synchronisée partout : **iPhone + Android + PC** !

---

## ✅ Ce qui fonctionne déjà maintenant (sans rien configurer)
1. **Compte Cloud E-mail / Pseudo + Code PIN** : ouvrez l'icône `☁️` en haut de l'application, créez un compte et votre progression est sauvegardée.
2. **Code de sauvegarde portable (`KLP-...`)** : exportez/importez un code texte unique pour transférer vos pièces, personnages et records vers n'importe quel appareil (même hors-ligne).

---

## 🗄️ Activer la base de données 100% permanente (gratuit — 2 minutes)
Par défaut sur le plan gratuit de Render, les fichiers locaux peuvent être réinitialisés lors d'un redémarrage. Pour que **rien ne disparaisse jamais** :

1. Créez une base **PostgreSQL gratuite** sur https://neon.tech ou https://supabase.com.
2. Copiez son URL de connexion (`postgresql://...`).
3. Sur **Render → votre service `jeu` → Environment**, ajoutez :
   - `DATABASE_URL` = `postgresql://...`
   - `CLOUD_SESSION_SECRET` = une phrase secrète aléatoire (ex: 32 caractères).
4. Redéployez — le serveur créera automatiquement la table `kalima_profiles` !

---

## 🔑 Activer le bouton officiel « Se connecter avec Google » (gratuit — 3 minutes)
1. Allez sur https://console.cloud.google.com → **APIs & Services → Credentials**.
2. Créez un **OAuth 2.0 Client ID** de type **Web application**.
3. Dans **Authorized JavaScript origins**, ajoutez :
   - `https://jeu-itj4.onrender.com`
   - `http://localhost:3000` (pour vos tests locaux)
4. Copiez le **Client ID** (`...apps.googleusercontent.com`).
5. Sur **Render → Environment**, ajoutez :
   - `GOOGLE_CLIENT_ID` = `VOTRE_CLIENT_ID.apps.googleusercontent.com`
6. Le bouton **Sign in with Google** apparaîtra automatiquement dans le panneau `☁️` de KalimaPlay !
