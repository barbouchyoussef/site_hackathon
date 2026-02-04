// Import Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getFirestore, collection, addDoc, serverTimestamp } 
from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

 const firebaseConfig = {
  apiKey: "AIzaSyDu1igm9wI7lnV4Uyts9uayhKathqLJqlY",
  authDomain: "ihec-code-lab-help.firebaseapp.com",
  projectId: "ihec-code-lab-help",
  storageBucket: "ihec-code-lab-help.firebasestorage.app",
  messagingSenderId: "982331509311",
  appId: "1:982331509311:web:c9be4c7ff224799845468a"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

window.sendHelp = async function () {
  const name = document.getElementById("name").value.trim();
  const team = document.getElementById("team").value.trim();
  const table = document.getElementById("table").value.trim();
  const category = document.getElementById("category").value.trim();
  const problem = document.getElementById("problem").value.trim();

  if (!name || !team || !table || !category || !problem) {
    alert(" Merci de remplir tous les champs et choisir une catégorie !");
    return;
  }

  await addDoc(collection(db, "help_requests"), {
    participantName: name,
    team: team,
    table: table,
    category: category,
    problem: problem,
    status: "pending",
    createdAt: serverTimestamp()
  });

  const messageDiv = document.getElementById("message");

  // Message de succès
  messageDiv.textContent = " Ta demande a bien été envoyée !";
  messageDiv.style.color = "#c40000"; // Rouge Casa de Papel
  messageDiv.style.fontWeight = "700";

  // Réinitialiser le formulaire
  document.getElementById("name").value = "";
  document.getElementById("team").value = "";
  document.getElementById("table").value = "";
  document.getElementById("category").value = "";
  document.getElementById("problem").value = "";

  // Faire disparaître le message après 3 secondes
  setTimeout(() => {
    messageDiv.textContent = "";
  }, 3000);

};

