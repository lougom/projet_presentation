/* -------------------------------------------------------------------------- */
/*                                 Weapon.java                                */
/* -------------------------------------------------------------------------- */

abstract class Weapon {
    protected String name;
    protected int apcost;
    protected int damage;
    protected boolean melee = true;
    protected boolean taken = false; 


    Weapon(String weapon, int apcost, int damage, boolean melee) {
        this.name = weapon;
        this.apcost = apcost;   
        this.damage = damage;
        this.melee = melee;

    };
    public boolean isTaken() { 
        return this.taken; 
    }
    public void setTaken(boolean taken) { 
        this.taken = taken;
     } 

    public String getName() {
        return this.name;
    };

    public int getApcost() {
        return this.apcost;

    };

    public int getDamage() {
        return this.damage;

    };

    public boolean isMelee() {
        return this.melee;

    };

    // Méthode abstraite
    public abstract void attack();

}
