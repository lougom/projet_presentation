/* -------------------------------------------------------------------------- */
/*                               Character.java                               */
/* -------------------------------------------------------------------------- */

abstract class Character implements Movable , Comparable<Character>  {
    protected final String RPGClass;
    protected String name;
    protected int life = 50;
    protected int agility = 2;
    protected int strength = 2;
    protected int wit = 2;
    protected int capacity;

    Character(String name, String RPGClass, int capacity) {
        this.capacity = capacity;
        this.RPGClass = RPGClass;
        this.name = name;

    }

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
        System.out.println(this.name + ": Rrrrrrrrr....");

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

    public int getCapacity() {
        return capacity;
    }

    public int compareTo(Character other) {
        if (other == null)
            return 0;

        // CAS 1 : Même type
        if (this.getClass().equals(other.getClass())) {
            return this.capacity - other.capacity;
        }

        // CAS 2 : Un Warrior et un Mage
        if (this instanceof Warrior && other instanceof Mage) {
            // Le Warrior gagne SEULEMENT s'il est multiple du Mage
            if (this.capacity % other.capacity == 0) {
                return 1; // Warrior gagne
            }
            return -1; // Mage gagne
        }

        if (this instanceof Mage && other instanceof Warrior) {
            // Le Mage gagne SAUF si le Warrior est multiple du Mage
            if (other.capacity % this.capacity == 0) {
                return -1; // Warrior gagne
            }
            return 1; // Mage gagne
        }

        return 0;
    }
}
