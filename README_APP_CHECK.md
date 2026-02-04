Activation d'App Check (rapide)

1) Console Firebase → App Check → Ajoute ReCAPTCHA v3 (ou Play Integrity pour Android etc.).
   - Copie la clé "site key" (ReCAPTCHA v3) pour le web.

2) Dans ton front `admin.html` remplace la valeur `REPLACE_WITH_RECAPTCHA_SITE_KEY` par la clé site qu'on a récupérée.

3) Active App Check enforcement pour ton projet (optionnel au début, utile en production).

4) Déploye les Cloud Functions et Hosting :
   - cd functions && npm install
   - firebase deploy --only functions,hosting
Mode dev / tests locaux (bypass App Check)
- Pour faciliter les tests locaux sans App Check, la Function accepte un header `X-DEV-MODE: 1` **seulement** si la variable d'environnement `ALLOW_DEV_BYPASS` est définie à `1` sur l'environnement functions (ex: lors de l'utilisation du local emulator).
- Exemple (PowerShell) pour tests locaux avec l’émulateur :
  - `$env:ALLOW_DEV_BYPASS = "1"`
  - `firebase emulators:start --only functions`
- **Ne mettez jamais `ALLOW_DEV_BYPASS=1` en production.**
Notes de sécurité
- Utilise des domaines dédiés pour chaque équipe (ex: `admin.it.example.com`) et adapte `DOMAIN_MAP` dans `functions/index.js`.
- Le middleware `verifyAppCheck` protège l'API contre les requêtes falsifiées. Active l'enforcement App Check dans la console Firebase pour plus de sécurité.

Option simple (client-only)
- Vous pouvez supprimer l'API et utiliser Firestore côté client avec `onSnapshot` pour l'interface admin (implémenté dans `admin.html`) pour une mise en place rapide.
- Attention : ce mode est **moins sûr** — sans Auth + règles Firestore, n'importe qui peut lire/mettre à jour les demandes. Si vous gardez ce mode en production, configurez des règles Firestore strictes ou ajoutez une authentification administrateur.
