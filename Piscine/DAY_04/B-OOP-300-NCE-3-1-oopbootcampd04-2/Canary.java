/* -------------------------------------------------------------------------- */
/*                                 Canary.java                                */
/* -------------------------------------------------------------------------- */
public class Canary extends Animal {
    private int eggs;

    public Canary (String mane){
        super(mane , 2 , Animal.Type.BIRD);
        System.out.println("Yellow and smart? Here I am!");

    }
    public int getEggsCount() {
        return this.eggs;
        
    }
    public void layEgg(){
        this.eggs ++;
        
    }

}
