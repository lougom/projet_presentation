
document.addEventListener("DOMContentLoaded", () => {
  const range = document.getElementById("range");
  const kmValue = document.getElementById("kmValue");
  const cityInput = document.getElementById("city");
  const locateBtn = document.getElementById("locateBtn");


  if (range) {
    function updateRange() {
      const value = range.value;
      kmValue.textContent = value + " km";
      const percent = ((value - range.min) / (range.max - range.min)) * 100;
      range.style.background = `linear-gradient(to right, #ff7043 ${percent}%, #eee ${percent}%)`;
    }
    range.addEventListener("input", updateRange);
    updateRange();
  }

 
  if (locateBtn) {
    locateBtn.addEventListener("click", () => {
      if (navigator.geolocation) {
        const originalText = locateBtn.innerHTML;
        locateBtn.innerHTML = "Recherche en cours veuillez patienter..";
        
        navigator.geolocation.getCurrentPosition(async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
            const data = await resp.json();
            const city = data.address.city || data.address.town || data.address.village;
            cityInput.value = city || "";
          } catch (e) {
            alert("Erreur réseau");
          } finally {
            locateBtn.innerHTML = originalText;
          }
        }, () => {
          alert("Accès refusé");
          locateBtn.innerHTML = originalText;
        });
      }
    });
  }

 
  const avatarBtn = document.getElementById("avatarBtn");
  const avatarInput = document.getElementById("avatarInput");
  const avatarPreview = document.getElementById("avatarPreview");
  const avatarText = document.getElementById("avatarText");

  if (avatarBtn && avatarInput) {
    avatarBtn.addEventListener("click", (e) => {
      e.preventDefault(); // en cas d'erreur
      avatarInput.click();
    });

    avatarInput.addEventListener("change", () => {
      const file = avatarInput.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          avatarPreview.src = e.target.result;
         
          avatarPreview.hidden = false;
          if (avatarText) avatarText.style.display = "none";
        };
        reader.readAsDataURL(file);
      }
    });
  }

 // une fois que c valide
  const validateBtn = document.getElementById("validateBtn");
  if (validateBtn) {
    validateBtn.addEventListener("click", () => {
      console.log(kmValue.textContent.split(" ")[0]);
      console.log(cityInput.value);
      console.log(localStorage.getItem("userId"))
      console.log(avatarPreview.src.split(",")[1]);







      
      User_Photo_Position()

      async function User_Photo_Position(){
        const response = await fetch("http://localhost:3000/auth/register_photo", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            photo1 : avatarPreview.src.split(",")[1],
            city_User :cityInput.value ,
            Perimeter_km :kmValue.textContent.split(" ")[0],
            id : localStorage.getItem("userId")

          })
        });
      }
     

      alert("Profil enregistré !");
      //window.location.href = "home.html";
    });
  }
});