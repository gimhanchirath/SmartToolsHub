# SmartToolsHub Firebase Secure Admin

## Files
- `index.html`, `style.css`, `script.js`: public website
- `admin.html`, `admin.css`, `admin.js`: private admin interface
- `firebase-config.js`: Firebase web app configuration (replace placeholders)
- `firestore.rules`: Firestore access control rules

## Firebase setup (do these steps before publishing)
1. Open https://console.firebase.google.com/ and create a Firebase project.
2. Add a Web App to the project. Copy its Firebase config into `firebase-config.js`.
   The web config is public client configuration. Never put a service-account JSON/private key in this website.
3. In Authentication > Sign-in method, enable Email/Password.
4. In Authentication > Users, add your own admin email and a strong unique password. Do not add a public sign-up form.
5. Copy the new user's UID from Authentication > Users.
6. Create a Cloud Firestore database.
7. In Firestore Data, create collection `admins`, then create a document whose document ID is exactly that user's UID. Add field `active` (boolean) = `true`.
   Do not allow client-side creation of admin documents. The rules below deny it.
8. In Firestore Rules, paste `firestore.rules` and Publish.
9. Add your GitHub Pages domain in Authentication > Settings > Authorized domains if it is not already listed.
10. Upload all these files to the root of the existing GitHub Pages repository and commit.

## URLs
- Public site: `https://YOUR_GITHUB_USERNAME.github.io/YOUR_REPOSITORY/`
- Admin page: `https://YOUR_GITHUB_USERNAME.github.io/YOUR_REPOSITORY/admin.html`

## Important security notes
- The Admin page is not secret; the Firestore rules are the actual security boundary.
- A user must sign in AND have an `admins/{their-auth-uid}` document with `active: true`.
- Public visitors can read only posts with `published: true`.
- Only authorized admins can create, update, or delete posts.
- Never put Firebase Admin SDK credentials, service-account JSON, or private keys in GitHub Pages.
- This setup secures Firestore post management. If you later upload images to Firebase Storage, configure Storage Rules separately.
