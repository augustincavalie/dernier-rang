# Dernier Rang : étape 1 (socle)

Contenu : connexion (Google + code par e-mail), saisie d'une séance (recherche TMDB, séances passées dès le 1er nov. 2026), historique, stats du mois avec navigation entre les mois, barre avec le + central.
Pas encore fait : badges, mini récap et partage en image, abonnements, écran « Pour toi », teasing du récap, suppression du compte, import des salles OpenStreetMap, notifications.

## Mise en route
1. Installe Node.js (version 18 ou plus), puis dans ce dossier : `npm install`.
2. **Supabase** (supabase.com, région Europe) : crée un projet, ouvre SQL Editor et exécute `supabase/schema.sql`.
3. Supabase > Authentication > Providers : active **Email** et **Google** (il faut un identifiant OAuth créé dans Google Cloud Console ; l'URL de retour à y mettre est affichée dans Supabase).
4. Supabase > Authentication > Email Templates > « Magic Link » : ajoute `{{ .Token }}` dans le texte, pour que l'e-mail contienne le code à 6 chiffres.
5. Supabase > Authentication > URL Configuration : ajoute l'adresse de ton site (et `http://localhost:5173` pour tester).
6. **TMDB** (themoviedb.org) : crée un compte, demande une clé API (usage non commercial).
7. Copie `.env.example` en `.env` et remplis les trois valeurs (Supabase > Settings > API pour les deux premières).
8. `npm run dev` pour tester, puis déploie sur Vercel ou Netlify (commande `npm run build`, dossier `dist`) en recopiant les trois variables dans leurs réglages.

Notes : la clé TMDB est visible dans le navigateur, ce qui est courant pour ce type d'usage. La mention TMDB est sur l'écran de connexion ; le logo TMDB sera ajouté dans la page « À propos ».
