/* -------------------------------------------------------------------------- */
/*                                Monster.java                                */
/* -------------------------------------------------------------------------- */
abstract class Monster extends Unit {
    protected int damage;
    protected int apcost;

    public Monster(String mane, int hp, int ap) {
        super(mane, hp, ap);

    }

    public int getDamage() {
        return this.damage;

    }

    public int getApcost() {
        return this.apcost;

    }

    public boolean attack(Fighter target) {
        if (this.getHp() <= 0) return false;
        
        if (this.getCloseTarget() != target) {
            System.out.println(this.getName() + ": I'm too far away from " + target.getName() + ".");
            return false;
        } else {
            if (this.getAp() >= this.apcost) {
                target.receiveDamage(this.damage);
                this.ap -= this.apcost;
                System.out.println(this.getName()+" attacks "+target.getName()+".");
                return true;
            }
            return false;
        }

    }
    public boolean equip (Weapon weapon) {
        System.out.println("Monsters are proud and fight with their own bodies.");
        // Retournez faux car La méthode permet de prendre une arme alors que dans le message les monstres sont fiers de se battre avec leur propre corps
        return  false;
        
    }

}
