/* -------------------------------------------------------------------------- */
/*                           AssaultTerminator.java                           */
/* -------------------------------------------------------------------------- */
public class AssaultTerminator extends SpaceMarine {
    AssaultTerminator(String name){
        super (name , 150  , 30);
        System.out.println(name+" has teleported from space.");
        equip(new PowerFist()); 
    }


    public void receiveDamage(int damage){
        damage -= 3;
        if (damage <=0){
            damage =1;

        }
        this.hp -= damage;

    }
}
