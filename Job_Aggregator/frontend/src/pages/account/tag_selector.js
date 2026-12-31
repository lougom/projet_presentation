/*
** EPITECH PROJECT, 2026
** job_aggregator
** File description:
** tag_selector
*/
data_page()
async function data_page () {
  const url =  `http://localhost:3000/user/get_profiler`;
  let token = localStorage.getItem('token');
   
  const myHeaders = new Headers();

  myHeaders.append("Content-Type", "application/json");
  myHeaders.append("authorization", `Bearer ${token}`);    

  const request  = await fetch(url, {
  method: "GET",
  headers : myHeaders,
  });

  if (!request.ok){
    window.location.href = '../login/login.html';
  }

  const data = (await request.json());
  
  console.log(data);
  
  name(data);
}


// Initialisation de la page 
async function name(data) {
    
  const page = document.querySelector(".profile-form");
  page.innerHTML = 
    `<div class="form-grid">
        <div class="field">
            <label for="name">Nom</label>
            <input type="text" id="name" value="${data.name}" placeholder="Votre nom">
        </div>

        <div class="field">
            <label for="firstname">Prénom</label>
            <input type="text" id="firstname" value="${data.firstname}" placeholder="Votre prénom">
        </div>

        <div class="field">
            <label for="email">Email</label>
            <input type="email" id="email" value="${data.email}" placeholder="votre.email@exemple.com">
        </div>

        <div class="field">
            <label for="phoneNumber">Téléphone</label>
            <input id="phoneNumber" type="tel" value="${data.phone_number}" placeholder="0123456789">
        </div>

        <div class="field">
            <label for="localisation">Localisation</label>
            <input type="text" id="localisation" value="${data.localisation}" placeholder="Rennes, France">
        </div>

        <div class="field field-wide">
            <label for="tagInput">Tags</label>
            <div class="tag-container" id="tagContainer">
                <input type="text" id="tagInput" placeholder="Ajoutez un tag puis Entrée">
            </div>
        </div>

      <div class="submit-btn-container">
        <button type="submit" class="submit-btn">Enregistrer</button>
      </div>

    </div>
  `;  
    
  

  const input = document.getElementById("tagInput");
    
    
  let tags = [];
    
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
  
      const value = input.value.trim();
  
      if (value && !tags.includes(value) && tags.length < 5) {
  
          tags.push(value);
          createTag(value);
      }
  
      input.value = "";
    }
  });
  
  function createTag(text) {
    const container = document.getElementById("tagContainer");
    const tag = document.createElement("div");
    tag.classList.add("tag");

    const span = document.createElement("span");
    span.textContent = text;

    const removeBtn = document.createElement("button");
    removeBtn.innerHTML = "&times;";
    removeBtn.addEventListener("click", () => {
      container.removeChild(tag);
      tags = tags.filter(t => t !== text);
    });

    tag.appendChild(span);
    tag.appendChild(removeBtn); 
    container.insertBefore(tag, input);
  }

  for (const user_tag of Object((data.tag).split(","))) {
    createTag(user_tag);
  }
}


document.addEventListener('DOMContentLoaded', function() {
  
  document.body.addEventListener('click', function(e) {
    
    if (e.target && e.target.classList.contains('submit-btn')) {
      
      e.preventDefault(); 
      
      save_profile();
      

    }
  });
});

