// Enregistrer un lien URL dans le localStorage
let Chiffrement=document.querySelector("footer>div")
let url = "https://cdn.partoo.co/avatar/prod/e824e41d-0f8d-4ba9-9080-5b4e62feaaff/c1add2ec-2310-4f2d-925a-e6f7f38b695f.png";
const imag = fetch (url).then((imag) => 
    imag.blob().then((Rimag) => {
        const str_Rimag = new FileReader();
        str_Rimag.onloadend =function(){
            localStorage.setItem ("task01_img",getBase64StringFromDataURL(str_Rimag.result));
        };
        str_Rimag.readAsDataURL (Rimag);


})
)


