document.getElementById("loginForm").addEventListener("submit", async function (e) {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    const response = await fetch("http://localhost:3000/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: email,
        password: password
      })
    });

    const data = await response.json();
    
    if (!response.ok) {
      if (data.message === "User not found") {
        alert("Ce compte n'existe pas. Redirection vers l'inscription...");
        window.location.href = "index.html";
      } else {
        alert("Erreur : " + data.message);
        window.location.href ="index.html"
      }
      return;
    }

    alert("Connexion réussie !");
    localStorage.setItem("token", data.token);


  } catch (error) {
    console.error("Erreur réseau :", error);
    alert("Impossible de contacter le serveur.");
  }
});
