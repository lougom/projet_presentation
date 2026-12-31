async function fetch_GET (url) {
    let token = localStorage.getItem('token');
   
    const myHeaders = new Headers();
 
    myHeaders.append("Content-Type", "application/json");
    myHeaders.append("authorization", `Bearer ${token}`);    
    const data = await fetch(url, {
    method: "GET",
    headers : myHeaders,
    });
   
    if (!data.ok){
        window.location.href = '../login/login.html';
    }
    
    return data;
    
}
async function fetch_POST (url , myBody = "") {
    let token = localStorage.getItem('token');
   
    const myHeaders = new Headers();
 
    myHeaders.append("Content-Type", "application/json");
    myHeaders.append("authorization", `Bearer ${token}`);    
    const data = await fetch(url, {
    method: "POST",
    headers : myHeaders,
    body : JSON.stringify({id : myBody}),
    });
   
    if (!data.ok){
        window.location.href = '../login/login.html';
    }
    
    return data;
    
}

Page()
async function Page () {
    const table  = document.querySelector("table");
    table.innerHTML = '';
    const url = `http://localhost:3000/admin/get_All_user`;
    const resultat = await fetch_GET (url);
    
    
    
    if (!resultat.ok){
        window.location.href = "../homepage/homepage.html";
    }
    const data_all_user = (await resultat.json()).message;
    
    
    const user = document.createElement('thead');
    user.innerHTML = `
        <tr>
            <th>ID</th>
            <th>Photo</th>
            <th>Nom / Prénom</th>
            <th>Email</th>
            <th>Rôle</th>
            <th>Localisation</th>
            <th>Téléphone</th>
            <th>Tags</th>
            <th>Actions</th>
        </tr>`;
    table.appendChild(user);

    for (const obg of Object(data_all_user)) {
        const user = document.createElement('thead');
        user.innerHTML=  `
            <tr>
                <td># ${obg.id}</td>
                <td><div class="user-img-mini"></div></td>
                <td><strong>${obg.firstname}</strong> ${obg.name} </td>
                <td>${obg.email}</td>
                <td><option value="admin">${obg.role}</option>
                </td>
                <td>${obg.localisation}</td>
                <td>${obg.phone_number}</td>
                <td>${obg.tag}</td>
                <td>
                    <button class="ban-btn" id="${obg.id}">UP</button>
                    <button class="ban-btn" id="${obg.id}">DOWN</button>
                </td>
            </tr>
            `;
        table.appendChild(user);
    }
}



// Attendez que le DOM initial 
document.addEventListener('DOMContentLoaded', async function() {
  // Choisissez un parent STATIQUE présent dès le départ (ex: body, ou un conteneur spécifique)
  const staticParent = document.body; 

  staticParent.addEventListener('click', async function(e) {
    const btn = e.target.closest('.ban-btn'); 
    
    if (btn) {
      
        if (btn.textContent.trim() === 'UP') {
            const url = `http://localhost:3000/admin/up`;
            const resultat = await fetch_POST (url , btn.id);    
            alert(JSON.stringify(await resultat.json()));
        } 
      
        if (btn.textContent.trim() === 'DOWN') {
            const url = `http://localhost:3000/admin/down`;
            const resultat = await fetch_POST (url , btn.id);
            alert(JSON.stringify(await resultat.json()));
        }
        Page();
    }
  });
});
