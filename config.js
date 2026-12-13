// Almacén compartido de sellos: Firestore del proyecto Etome (etome-3b4b6).
// La apiKey no está en el repo: el workflow de GitHub Pages
// (.github/workflows/pages.yml) la mete desde el secreto FIREBASE_API_KEY al
// publicar. Sin apiKey (en local, o en los tests) la app va en modo local.
// Para probar online en local, pon la clave aquí sin hacer commit.
window.PASAPORTE_CONFIG = {
  firebase: {
    apiKey: "",
    authDomain: "etome-3b4b6.firebaseapp.com",
    projectId: "etome-3b4b6",
    appId: "1:846905881860:web:075dd95bd9a651e1508c51",
  },
};
