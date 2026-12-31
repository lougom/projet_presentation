async function getuser() {
    let token = localStorage.getItem('token');
   
    const myHeaders = new Headers();
 
    myHeaders.append("Content-Type", "application/json");
    myHeaders.append("authorization", `Bearer ${token}`);
   
    const data = await fetch("http://localhost:3000/user/get_profiler", {
    method: "GET",
    headers : myHeaders,
    })
   
 
   
    if (!data.ok){
        window.location.href = '../login/login.html';  
    }
 
    let resultat = (await data.json())
   
    resultat = [(resultat.tag).split(",") , resultat.localisation];
   
    return resultat;
   
}
Start ();
async function Start () {
    await Admin();
    const [all_tag_user, loc] = await getuser();
    
    for (const Obg of Object(all_tag_user)) {
        let url = `http://localhost:3000/jobs?`;
        url += `city=${loc.trim()}&`;
        url += `search=${Obg.trim()}`;
        
        
        const list_post_20 = await fetch_(url);   
                
        for (const post of Object(list_post_20)){
                       
            add_page_poste(post);
           
        }
    }
}
async function Admin () {
   
    const myHeaders = new Headers();
    const url = "http://localhost:3000/user/get_profiler";
    myHeaders.append("Content-Type", "application/json");
    myHeaders.append("authorization", `Bearer ${localStorage.getItem('token')}`);    
    const Resulte = await fetch(url, {
    method: "GET",
    headers : myHeaders,
    });
   
     if (!Resulte.ok){
         window.location.href = '../login/login.html';
     }

    const data = await Resulte.json();
    const menu_content = document.querySelector(".menu-content");
    const Admin = document.createElement("a");
    Admin.href = "../account/admin.html";
    Admin.textContent = "Administration";
    if (data.role == "admin"){
    menu_content.appendChild(Admin);  
    }
    
    
}
async function fetch_ (url) {
    let token = localStorage.getItem('token');
   
    const myHeaders = new Headers();
 
    myHeaders.append("Content-Type", "application/json");
    myHeaders.append("authorization", `Bearer ${token}`);    
    const data = await fetch(url, {
    method: "GET",
    headers : myHeaders,
    });
   
    if (!data.ok){
        window.location.href = '../login/login.html'  ;
    }
 
    const resultat = (await data.json());
    
    return resultat;
}


function add_page_poste (data_post) {    
    const job_grid = document.querySelector(".job-grid");
    const post = document.createElement('div');
    post.className = "job-card";
    const jobDetailUrl = `../offer/offer.html?id=${encodeURIComponent(data_post.id)}`;
    post.innerHTML=
    `
        <div class="card-header">
            <div class="company-logo-placeholder">${data_post.companyName}</div>
            <div class="job-info">
                <h3>${data_post.title}</h3>
                <p class="company">${data_post.companyName}</p>
                <p class="location">📍${data_post.formattedPlaces}</p>
            </div>
        </div>
        <p class="skills">${data_post.skillsList}</p>
        <div class="card-actions">
            <a class="apply-btn details-btn" href="${jobDetailUrl}">Voir plus</a>
            <button class="apply-btn" id="${data_post.id}">Favorite</button>
        </div>
    `;

    job_grid.appendChild(post);
 
}
 
 
 
/*<-----------------If the user clicks on the search button-------------------->*/
 
 
const div = document.querySelectorAll("input");
document.querySelector(".search-btn").addEventListener("click", () => {
    
    
    
    let Search = [];
    if(div[0].value.length !== 0 && div[1].value.length !== 0){
        
        let url = `http://localhost:3000/jobs?`;
        url += `city=${(div[1].value).trim()}&`;
        url += `search=${(div[0].value).trim()}`;
        console.log(url);
        
        search(url);

    }
    if(div[0].value.length !== 0 && div[1].value.length == 0){
        let url = `http://localhost:3000/jobs?`;
        url += `search=${(div[0].value).trim()}`;
        search(url);
    }
    
    if(div[1].value.length !== 0 && div[0].value.length == 0){
        let url = `http://localhost:3000/jobs?`;
        url += `city=${(div[1].value).trim()}`;
        
        search(url);
    }  
});
async function search (url) {
    console.log(url);
    
    
    document.querySelector(".job-grid").innerHTML=""

    const list_post_20 = await fetch_(url);   
            
    for (const post of Object(list_post_20)){              
        add_page_poste(post);
    }   
}


/*<-----------------If the user clicks on ( View more) button-------------------->*/

document.querySelector(".search-btn").addEventListener("click", () => {
    
    
    
    let Search = [];
    if(div[0].value.length !== 0 && div[1].value.length !== 0){
        
        let url = `http://localhost:3000/jobs?`;
        url += `city=${(div[1].value).trim()}&`;
        url += `search=${(div[0].value).trim()}`;
        console.log(url);
        
        search(url);

    }
    if(div[0].value.length !== 0 && div[1].value.length == 0){
        let url = `http://localhost:3000/jobs?`;
        url += `search=${(div[0].value).trim()}`;
        search(url);
    }
    
    if(div[1].value.length !== 0 && div[0].value.length == 0){
        let url = `http://localhost:3000/jobs?`;
        url += `city=${(div[1].value).trim()}`;
        
        search(url);
    }  
});




// const newUrl = `/?????.html?Paige=`;
// window.location.href = newUrl;
