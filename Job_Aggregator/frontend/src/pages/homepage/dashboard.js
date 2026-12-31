// j'appelle le serveur et je recupere les stats pour le graphique 
let token = localStorage.getItem('token');

const myHeaders = new Headers();

myHeaders.append("Content-Type", "application/json");
myHeaders.append("authorization", `Bearer ${token}`);
fetch('http://localhost:3000/jobs/stats/cities', {
    method: "GET",
    headers : myHeaders,
    
    })

    .then(response => response.json()) // je transforme la reponse en liste lisible
    .then(villesData => {
        // maintenant j'ai les donnees et on creer le graphique

        const ctx = document.getElementById('myChart');

        new Chart(ctx, {
            type: 'bar',
            data: {
                
                // j'utile .map() pour extraire les noms de villes
                labels: villesData.map(item => item.city),
                datasets: [{
                    label: 'Les offres par ville',
                    data: villesData.map(item => item.count),
                    backgroundColor: 'rgba(54, 162, 235, 0.6',
                    borderWidth: 1
                }]
    },
    options: {
      scales: {
        y: 
        { beginAtZero: true }
      }
    }
  });
})
.catch(error => console.error("Erreur stats :", error));

fetch('http://localhost:3000/jobs' ,{
    method: "GET",
    headers : myHeaders,
    
    })

.then(res => res.json()) 


.then(jobs => {
    const container = document.getElementById('jobs-container');
    container.innerHTML = jobs.slice(0,3).map(job => `
        <div class="job-item">
            <strong>${job.title}</strong @ ${job.companyName}<br>
            <small> Localisation : ${job.formattedPlaces}</small><br>
            <span style="background:#e8f4fd; color:#2980b9; padding:2px 6px; border-radius:4px; font-size:0.8rem;">
                IA : ${job.ai_category || 'Non classer'}
            </span>
        </div>
    `).join('');
})
.catch(error => window.location.href = "../login/login.html");
