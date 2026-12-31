export function fizzBuzz(num) {
    let text=""
    
    for (let i=1;i<=num ;i++){
         text+=", "
        if (i%5===0 && i%3===0){
            text+=("FizzBuzz")
            
        } else{
            if (i%5===0 && i%3!=0) {
                text+=("Buzz");
                
            }
            if (i%3===0 && i%5!=0 ) {
                text+=("Fizz"); 
                
            }
              if (i%3!=0 && i%5!=0 ) {
                 text+=(String(i));
                 
                
            }
        }

           
            
            
        }
        
        console.log(text);
    }

fizzBuzz(16)