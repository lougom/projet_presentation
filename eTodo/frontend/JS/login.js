const form = document.querySelector("form");
const Button = document.querySelector("#loginBtn");




// \/ Empêcher le rechargement de la page après le dernier entrée 
form.addEventListener("submit", function (e) {
  e.preventDefault(); });

// \/ Récupérer les informations des Box
Button.addEventListener('click',() =>{
    
    const email = document.querySelector("#Username").value;
    const password = document.querySelector("#Password").value;
    if (email != "",password != ""){
    Verification({ email , password })
    return 
    
    }
});




// \/ Quand on appuie sur entrée Ou on clique sur le bouton 





    
async function Verification ({ email , password }){
  let Authentification = await fetch ("http://localhost:3000/auth/login" , {
      method: "POST",
      headers: {'Content-Type' : 'application/json'},
      body: JSON.stringify({ email , password })
    
  });
  const data_jwt = await Authentification.json();
  if (data_jwt.token){
  localStorage.setItem("jwt",data_jwt.token);
  
  window.location.assign("./index.html");
  }else{
      alert("Email ou mot de passe incorrect");
  }
}





const darkModeToggle = document.getElementById("darkModeToggle");
Initial_mode();
const body = document.body;


   
    if (localStorage.getItem("darkMode") === "enabled") {
      body.classList.add("darkmode");
    }


    darkModeToggle.addEventListener("click", () => {
      body.classList.toggle("darkmode");

      if (body.classList.contains("darkmode")) {
        localStorage.setItem("darkMode", "enabled");
        darkModeToggle.textContent = "🌙";
      } else {
        localStorage.setItem("darkMode", "disabled");
        darkModeToggle.textContent = "☀️";
      }
    });

function Initial_mode(){
    if (localStorage.darkMode === "enabled") {
    darkModeToggle.textContent = "🌙";
  } else {
    darkModeToggle.textContent = "☀️";
  }
}

