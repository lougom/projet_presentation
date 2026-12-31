
//localStorage.removeItem(data,darkMode);


if(localStorage.jwt){
    
  Verification();
  async function Verification(){
    
    let Authorisation = await fetch ("http://localhost:3000/auth/jwt" ,{
      method: "POST",
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(localStorage)
    });
    
    const data = await Authorisation.json()
  
    if (String(data.valid) === "false"){
      window.location.replace("./login.html");
    }else{
      localStorage.setItem("user_id",data.decoded.id);
    }
  }
}else{
  window.location.replace("./register.html");
  
}

// Récupère la donnée dans La table SQL Puis insérage dans le localStorage \/\/\/\/


Todo_user ()

async function Todo_user (){
  localStorage.setItem("data" , "")
  const token = localStorage.getItem('jwt');     
  const Todo_user  = await fetch("http://localhost:3000/todos/",{
  method: 'GET', 
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`, 
    }
  });
  
  const data_user = await Todo_user.json();

  let localhost_User_data=""
  for(i=0 ; i <= (data_user.length-1) ; i++){
      
    const data_user_ligmo = data_user[i];
    const blok0 = data_user_ligmo.status;
    const blok1 =`<li draggable="true">`;
    const blok1_checked = `<li draggable="true" class="checked">`
    const blok2 = String(data_user_ligmo.title);
    const blok3 = `<small style="margin-left: 10px; color: rgb(136, 136, 136);"> `;
    const blok4 =String(data_user_ligmo.description);
    const blok5=`</small><span>×</span></li>`;
    if (blok0!="finish"){
      localhost_User_data = localhost_User_data+(blok1+blok2+blok3+blok4+blok5);
    }else{
      localhost_User_data = localhost_User_data+(blok1_checked+blok2+blok3+blok4+blok5);
    }
  }
  

  //<li draggable="true">e<small style="margin-left: 10px; color: rgb(136, 136, 136);"> (créé le 28/11/2025)</small><span>×</span></li>
  //<li draggable="true" class="checked">e<small style="margin-left: 10px; color: rgb(136, 136, 136);"> 
  localStorage.setItem("data" , localhost_User_data);
   suit()
  return data_user;
 

}

// Récupère la donnée dans La table SQL Puis insérage dans le localStorage ^^^^


function suit(){
  let inputBox = document.getElementById("input-box");
  let listContainer = document.getElementById("list-container");
  const darkModeToggle = document.getElementById("darkModeToggle");
  const body = document.body;


  function addTask() {
    if (inputBox.value === '') {
      alert("You must write something!");
    } else {
      
      let li = document.createElement("li");
      li.innerHTML = inputBox.value;

      let dateSpan = document.createElement("small");
      const now = new Date();
      const formattedDate = now.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      });

      dateSpan.textContent = " (créé le " + formattedDate + ")";
      dateSpan.style.marginLeft = "10px";
      dateSpan.style.color = "#888";
      li.appendChild(dateSpan);

      li.setAttribute("draggable", "true"); 
      addDragAndDropHandlers(li); 

      let span = document.createElement("span");
      span.innerHTML = "\u00d7";
      li.appendChild(span);

      // Insère la tâche en première position
      if (listContainer.firstChild) {
        listContainer.insertBefore(li, listContainer.firstChild);
      } else {
        listContainer.appendChild(li); // Si la liste est vide, ajoute l'élément normalement
      }
    }
    inputBox.value = "";
    saveData();
  }

  inputBox.addEventListener("keyup", function(event) {
    
      if (event.key === "Enter") {
          addTask();
      }
  });

  listContainer.addEventListener("click", function(e){
    if(e.target.tagName === "LI"){
      e.target.classList.toggle("checked");
      saveData();
    }
    else if(e.target.tagName === "SPAN"){
      e.target.parentElement.remove();
      saveData();
    }
  }, false);

  function saveData(){

    localStorage.setItem("data", listContainer.innerHTML);
    Safe_datax();
  }

  let Safe_data =(localStorage.data);

  function Safe_datax(){
  if (Safe_data!=(localStorage.data)){
   
    Safe_data = (localStorage.data);
    
    Clean_data_user();
    async function Clean_data_user(){
          const token = localStorage.getItem('jwt');     
          const reponse = await fetch("http://localhost:3000/todos/",{
          method: 'DELETE', 
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
        },
        });
        const finish_Clean = await reponse;
        
        Modification_data();
          
        async function Modification_data(){
          
          const listContainer = document.querySelectorAll("#list-container li");
          //const {title, description, due_time, status, user_id  ,created_at}
          for (let i = 0; i < listContainer.length; i++) {
            const li = listContainer[i];   
              
            const title = li.childNodes[0]?.nodeValue.trim();
            // title^^

            const description = li.querySelector("small")?.textContent.trim(); 
            // description^^ 

            const due_time = "9999-12-31 23:59:59"; 
            // due_time^^


            const checked = li.classList.contains("checked"); 
            
            let status = "Note_finish"; 
            if (checked){ 
              status = "finish" 
            } 
            //status^^
            const user_id = localStorage.user_id
            //user_id^^
            
            const created_at = "9999-12-31 23:59:59";
            // created_at^^


            const Finally_data = {title , description , due_time , status , user_id , created_at}
            
            Created_Task(Finally_data);

            async function Created_Task(){

              const token = localStorage.getItem('jwt');     
              const reponse = await fetch("http://localhost:3000/todos/",{
              method: 'POST', 
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
              },
              
              body: JSON.stringify(Finally_data)
              });


            }
          }
        }
      }
    } 
  } 
  



  function showTask() {

    listContainer.innerHTML = localStorage.getItem("data") || "";
    listContainer.querySelectorAll("li").forEach(li => {
      li.setAttribute("draggable", "true");
      addDragAndDropHandlers(li);
    });
  }

  if (localStorage.getItem("darkMode") === "disabled") {
    body.classList.add("darkmode");
    darkModeToggle.textContent = "☀️";
  } else {
    darkModeToggle.textContent = "🌙";
  }

  showTask();

  darkModeToggle.addEventListener("click", () => {
    Safe_datax();
    body.classList.toggle("darkmode");

    if (body.classList.contains("darkmode")) {
      localStorage.setItem("darkMode", "disabled");
      darkModeToggle.textContent = "☀️";
    } else {
      localStorage.setItem("darkMode", "enabled");
      darkModeToggle.textContent = "🌙";
    }
  });

  let draggedItem = null;

  refreshButton.addEventListener("click", () => {
    const checkedTasks = listContainer.querySelectorAll("li.checked");

    checkedTasks.forEach(task => {
      task.classList.add("task-remove");
      setTimeout(() => {
        task.remove(), 
        saveData();
      }, 200);
    });

    saveData();
  });

  function addDragAndDropHandlers(li) {
    li.addEventListener("dragstart", () => {
      draggedItem = li;
      li.classList.add("dragging");
    });
    li.addEventListener("dragend", () => {
      li.classList.remove("dragging");
      draggedItem = null;
      saveData();
    });

    li.addEventListener("dragover", (e) => {
      e.preventDefault();
      const draggingOver = e.target;
      if (draggingOver && draggingOver.tagName === "LI" && draggingOver !== draggedItem) {
        const bounding = draggingOver.getBoundingClientRect();
        const offset = e.clientY - bounding.top;
        const half = bounding.height / 2;

        if (offset > half) {
          draggingOver.insertAdjacentElement("afterend", draggedItem);
        } else {
          draggingOver.insertAdjacentElement("beforebegin", draggedItem);
        }
      }
    });
  }
}