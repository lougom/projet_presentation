const form = document.querySelector("form");

const loginBtn = document.querySelector("#loginBtn");

// Constantes dark mode Toggle
const darkModeToggle = document.querySelector("#darkModeToggle");
const body = document.body;

Initial_mode();
// \/ Empêcher le rechargement de la page après le dernier entrée 
form.addEventListener("submit", function (e) {
  e.preventDefault();
});


loginBtn.addEventListener("click" ,() =>{

    

    if (Thek()) {
      
        POST_Inscription();
         
        async function POST_Inscription (){

            const reponse = await fetch("http://localhost:3000/auth/register",{
            method: 'POST', 
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify(Thek() )
            });
           
          Created_JWT(reponse)

        }
      
    }
});


async function Created_JWT(reponse){


  if (reponse.statusText === "Created"){


    const jwt = await fetch ("http://localhost:3000/auth/login",{


      method: 'POST', 
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(Email_password_for_jwt())

    });

  const data_jwt = await jwt.json();

  localStorage.setItem("jwt",data_jwt.token)

  //     /\  localStora ge.setItem("jwt",ok.jwt);
  window.location.assign("./index.html"); 
  return("Inscription Valide");

      

  } else{
    alert ("Account already existed !");
    return("Inscription Invalid");
  }
}




function Thek(){

  const email= document.querySelector("#mail").value;
  const password =document.querySelector("#Password").value;  
  const name = document.querySelector("#Last_Name").value;
  const firstname = document.querySelector("#First_Name").value;
    
    
  if (email !=""&& password!="" && name != ""&& firstname !="" ){

      return {email , password , name , firstname};

    }
}

function Email_password_for_jwt(){
  const email= document.querySelector("#mail").value;
  const password =document.querySelector("#Password").value; 
  return { email , password }
}


// Dark mode suite

    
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