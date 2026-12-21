# Guide de publication de KalimaPlay sur l'App Store (depuis Windows, sans Mac)

Tout le projet iOS Capacitor (`com.kalimaplay.game`), l'icône `1024×1024` opaque, le `Info.plist`, les pages légales (`privacy.html`, `support.html`) et les workflows de build macOS dans le cloud sont déjà prêts dans ce dépôt.

---

## Étape 1 — Préparer votre compte Apple (depuis le navigateur Windows)

1. Souscrivez au **Apple Developer Program** (99 \$ / an) sur https://developer.apple.com/programs/.
2. Connectez-vous à **App Store Connect** : https://appstoreconnect.apple.com
3. Allez dans **Apps** → bouton **`+`** → **Nouvelle app** :
   - Plateforme : **iOS**
   - Nom : **KalimaPlay**
   - Langue principale : **Français** (ou **Arabe**)
   - **ID de bundle (Bundle ID)** : `com.kalimaplay.game` *(s'il est déjà pris, changez-le dans `capacitor.config.json` et `codemagic.yaml` et créez un nouvel identifiant sur developer.apple.com)*
   - SKU : `kalimaplay-ios-001`
4. Notez votre **Team ID** (visible dans https://developer.apple.com/account → *Membership details*, ex: `AB12CD34EF`).

---

## Étape 2 — Créer la clé API App Store Connect (`.p8`)

1. Dans **App Store Connect** → **Utilisateurs et accès** → onglet **Intégrations** → **Clés** → **API App Store Connect**.
2. Cliquez sur **`+` Générer une clé API** :
   - Nom : `KalimaPlay CI`
   - Accès : **App Manager** (ou **Admin** pour la gestion automatique des certificats cloud).
3. Notez :
   - **Issuer ID** (affiché en haut de la page)
   - **Key ID** (affiché sur la ligne de la clé créée)
4. Téléchargez le fichier **`AuthKey_XXXXXX.p8`** *(attention : téléchargeable une seule fois, ne le commitez jamais sur GitHub !)*.

---

## Étape 3 — Compiler & uploader vers TestFlight / App Store (au choix)

### Option A — GitHub Actions (`macos-15` gratuit/inclus sur dépôt public ou quota privé)
Le workflow est déjà prêt dans `.github/workflows/ios-appstore.yml`.

1. Dans **Windows PowerShell**, convertissez votre fichier `.p8` en Base64 (sans l'afficher dans le chat) :
   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\chemin\vers\AuthKey_XXXXXX.p8")) | Set-Clipboard
   ```
   *(Cela copie directement la valeur dans votre presse-papiers.)*
2. Sur GitHub (`https://github.com/Smathhh/jeu`) → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, ajoutez ces **4 secrets** :
   - `APPLE_TEAM_ID` : votre Team ID (10 caractères)
   - `APP_STORE_CONNECT_API_KEY_ID` : le Key ID
   - `APP_STORE_CONNECT_ISSUER_ID` : l'Issuer ID
   - `APP_STORE_CONNECT_API_KEY_BASE64` : collez le contenu copié à l'étape 1
   - *(Optionnel si vous préférez fournir un certificat existant)* : `APPLE_CERTIFICATE_BASE64` et `APPLE_CERTIFICATE_PASSWORD`
3. Allez dans l'onglet **Actions** de votre dépôt GitHub → **iOS App Store Build & Upload** → **Run workflow** :
   - Pour tester que Xcode compile sans erreur : laissez `upload_to_appstore` sur `false`.
   - Pour signer et envoyer vers **TestFlight / App Store Connect** : cochez `upload_to_appstore = true` et gardez `marketing_version = 1.0.0`.

> **Astuce :** L'application iOS se connecte automatiquement à `https://kalimaplay.vercel.app` pour le mode multijoueur en ligne et génère des QR codes valides.

### Option B — Codemagic (interface visuelle très simple)
Le fichier `codemagic.yaml` est déjà prêt à la racine du dépôt.

1. Créez un compte gratuit sur https://codemagic.io et connectez votre dépôt GitHub `Smathhh/jeu`.
2. Dans **Codemagic → Teams → Integrations → Developer Portal**, ajoutez votre clé API App Store Connect (Issuer ID, Key ID, fichier `.p8`) et nommez l'intégration **`KalimaPlayASC`**.
3. Cliquez sur **Start new build** en sélectionnant le workflow **`ios-appstore`**.
4. Codemagic crée automatiquement les certificats/profils de provisionnement, compile l'`.ipa` signé et le soumet directement à **TestFlight**.

---

## Étape 4 — Remplir la fiche & soumettre à Apple

1. Une fois le build visible dans **App Store Connect → TestFlight** (5 à 15 min après l'upload), testez-le sur un iPhone via TestFlight.
2. Remplissez la fiche App Store en copiant les textes prêts dans :
   - `store-metadata/fr.md` (Français)
   - `store-metadata/ar.md` (Arabe)
   - `store-metadata/en.md` (Anglais)
3. Utilisez les URLs hébergées automatiquement par votre serveur Render :
   - **Politique de confidentialité** : `https://kalimaplay.vercel.app/privacy.html`
   - **URL d'assistance** : `https://kalimaplay.vercel.app/support.html`
4. Ajoutez au moins **2–3 captures d'écran iPhone 6.9"** (1320×2868 px) ou 6.5" (1284×2778 px).
5. Dans **Confidentialité de l'app (App Privacy)** : indiquez *Aucune donnée utilisée pour le suivi* (Tracking: No).
6. Sélectionnez le build uploadé et cliquez sur **Ajouter pour soumission / Soumettre pour validation**.

---

## Remarque sur `karimelsherbinii/store-upload`
Ce dépôt est un plugin Claude Code conçu exclusivement pour les projets **Flutter** (`pubspec.yaml`) exécutés localement sur **macOS**. Comme **KalimaPlay** est une app **Capacitor** (`ios/`) développée sous **Windows**, les workflows `.github/workflows/ios-appstore.yml` et `codemagic.yaml` fournissent l'équivalent exact adapté à votre projet sans nécessiter de Mac.
