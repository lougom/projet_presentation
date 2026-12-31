let Texte=""
let Taxe_complet= document.querySelector ("footer>*")

Taxe_complet.addEventListener ("click",()=>{
    Texte = prompt("Your text ...")
    if( Texte.length >41) {
    Taxe_complet.textContent = (Texte.slice((Texte.length-42),(Texte.length)))
    }
});