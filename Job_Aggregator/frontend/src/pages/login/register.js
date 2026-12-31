const formulaire = document.getElementById('registerForm');

formulaire.addEventListener('submit', async function(event) {
    event.preventDefault(); 
    
    const formData = new FormData(formulaire);
    const data = Object.fromEntries(formData.entries());
    data.tag = data.tag.trim();
    data.tag = data.tag.split(",");
    data.tag = data.tag.map(item => item.trim());
    data.tag = data.tag.filter(item => item !== "");

    console.log(data);
    
    try {
        const response = await fetch('http://localhost:3000/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            const data = await response.json(); 
            localStorage.setItem("token" , data.token )
            
            alert("Inscription réussie !");
            window.location.href = "../homepage/homepage.html";
        } else {
            const errorData = await response.json();
            alert("Erreur : " + (errorData.message || "Une erreur est survenue"));
        }
    } catch (error) {
        console.error("Erreur :", error);
        alert("Impossible de contacter le serveur.");
    }
});