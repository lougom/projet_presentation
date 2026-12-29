/* -------------------------------------------------------------------------- */
/*                               Character.java                               */
/* -------------------------------------------------------------------------- */

abstract class Character implements Movable {
    protected final String RPGClass;
    protected String name;
    protected int life = 50;
    protected int agility = 2;
    protected int strength = 2;
    protected int wit = 2;

    Character(String name, String RPGClass) {
        this.RPGClass = RPGClass;
        this.name = name;

    }

    Character(String name) {
        this(name, "DefaultValue");

    }

    // Getter pour RPGClass (static car l'attribut est static)
    public String getRPGClass() {
        return RPGClass;
    }

    // Getter pour name
    public String getName() {
        return name;
    }

    // Getter pour life
    public int getLife() {
        return life;
    }

    // Getter pour agility
    public int getAgility() {
        return agility;
    }

    // Getter pour strength
    public int getStrength() {
        return strength;
    }

    // Getter pour wit
    public int getWit() {
        return wit;
    }

    public void attack(String weapon) {
        System.out.println(this.name + ": Rrrrrrrrr.... ");

    }

    @Override
    public void moveRight() {
        System.out.println(this.name + ": moves right");

    }

    @Override
    public void moveLeft() {
        System.out.println(this.name + ": moves left");

    }

    @Override
    public void moveForward() {
        System.out.println(this.name + ": moves forward");

    }

    @Override
    public void moveBack() {
        System.out.println(this.name + ": moves back");

    }

    public final void unsheathe() {
        System.out.println(this.name + ": unsheathes his weapon.");

    }
}
    