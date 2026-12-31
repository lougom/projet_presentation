
export function range(start,end,step=1) {
  
    if (step <0) {
        end-=1 ;
    }
    else {
        end+=1;
    }
    
    let list =[]
    for (let i=start;i!=end;i+=step){
        list.push(i)
    }
console.log(list)

}

