document.getElementById("input-group").addEventListener("submit", async function (e) {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const lastname = document.getElementById("lastname").value;
  const firstname = document.getElementById("firstname").value;

  try {
    const response = await fetch("http://localhost:3000/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: email,
        password: password,
        name: lastname,
        firstname: firstname
      })
    });

    const data = await response.json();

    if (response.ok) {

      localStorage.setItem("jwt", data.jwt);
      localStorage.setItem("userId", data.userId);

      console.log("Réponse backend :", data);

      window.location.href = "profile.html";

    } else {
      alert("Erreur : " + data.message);
    }

  } catch (error) {
    console.error("Erreur réseau :", error);
    alert("Impossible de contacter le serveur.");
  }
});
