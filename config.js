// Almacén compartido de sellos: Firestore del proyecto Etome (etome-3b4b6).
// La apiKey es pública a propósito (la web la necesita en el navegador): está
// limitada en Google Cloud a Cloud Firestore API y a mariasiaylolriot.github.io
// y localhost:8000. Lo que protege los sellos son las reglas de firestore.rules.
// Sin apiKey (como en los tests) la app va en modo local.
window.PASAPORTE_CONFIG = {
  firebase: {
    apiKey: "AIzaSyCAcCUivk4JRhQ4nn7-vgvFVohe5H9riMo",
    authDomain: "etome-3b4b6.firebaseapp.com",
    projectId: "etome-3b4b6",
    appId: "1:846905881860:web:075dd95bd9a651e1508c51",
  },
};
