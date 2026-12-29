// Adresse du Chat Trigger n8n (nœud « When chat message received »)
const WEBHOOK_URL = 'http://localhost:5678/webhook/051c9a09-cdcb-4167-9fe4-fdb26c37c117/chat';

const zone = document.getElementById('messages');
const champ = document.getElementById('texte');
const bouton = document.getElementById('envoyer');
let sessionId = crypto.randomUUID?.() || String(Date.now());
let attente = false;

// Ajoute une bulle (qui = 'bot' ou 'user') et la renvoie
function ajouter(texte, qui) {
  const div = document.createElement('div');
  div.className = 'msg ' + qui;
  div.innerHTML = '<div class="bulle"></div>';
  div.firstChild.textContent = texte; // textContent : le texte du modèle n'est jamais lu comme du HTML
  zone.appendChild(div);
  zone.scrollTop = zone.scrollHeight;
  return div;
}

function accueil() {
  zone.innerHTML = '';
  ajouter('Je suis Lou', 'bot');
  ajouter("Je t'aide à te connecter ou à créer un compte", 'bot');
}

async function envoyer() {
  const message = champ.value.trim();
  if (!message || attente) return;
  champ.value = '';
  attente = true;
  ajouter(message, 'user');
  const reponse = ajouter('…', 'bot');
  try {
    const rep = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sendMessage', sessionId, chatInput: message }),
    });
    let data = await rep.json();
    if (Array.isArray(data)) data = data[0];
    reponse.firstChild.textContent = String(data?.output || data?.text || '(réponse vide)').replace(/\\n/g, '\n');
  } catch (e) {
    reponse.classList.add('erreur');
    reponse.firstChild.textContent = 'Lou ne répond pas. Vérifie que n8n tourne et que le flux est publié.';
  }
  attente = false;
  champ.focus();
}

bouton.onclick = envoyer;
champ.onkeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyer(); }
};
document.getElementById('reset').onclick = () => {
  sessionId = crypto.randomUUID?.() || String(Date.now());
  accueil();
};

accueil();