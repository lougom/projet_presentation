
export function arrayFiltering(array,test) {
    
    let Division=[]
    for (let i= 1; i<=(array.length);i++) {
        console.log(i)
        if (array[i]%test ===0){
            Division.push(array[i]);   
        }
    }
    console.log(Division)
}