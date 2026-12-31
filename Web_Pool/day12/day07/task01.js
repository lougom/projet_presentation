let Clique=0
let NombreC= document.querySelector ("footer>*")
NombreC.textContent = Clique
NombreC.addEventListener ("click",()=>{
    Clique++
    NombreC.textContent = Clique
    
}); 