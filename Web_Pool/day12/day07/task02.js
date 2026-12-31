
let NombreC= document.querySelector ("footer>*")
let Dialogue =""


NombreC.addEventListener ("click",()=>{
    while (true){
        Dialogue = prompt ("What is your name");
        if( Dialogue != "") {
        break
        }

     }
     if(Dialogue !=null){
        if (confirm("Are you sure that "+Dialogue+" is your name ?") === true){
            alert ("Hello "+Dialogue +"!")
            NombreC.textContent = ("Hello "+Dialogue+'!')
        }
    }
     
   
});  