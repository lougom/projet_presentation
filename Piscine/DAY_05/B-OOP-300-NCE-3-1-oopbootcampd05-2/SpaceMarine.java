/* -------------------------------------------------------------------------- */
/*                              SpaceMarine.java                              */
/* -------------------------------------------------------------------------- */
abstract class SpaceMarine extends Unit {

    protected Weapon weapon;

    protected SpaceMarine(String name, int hp, int ap) {
        super(name, hp, ap);
    }

    
    public Weapon getWeapon() {
        
        return this.weapon;
        
    }
    
    @Override
    public void recoverAP() {
        this.ap += 9;
        if (this.ap > 50) {
            this.ap = 50;
        }
    }
    
    public void setWeapon(Weapon weapon) {
        if (this.weapon != null && this.weapon.getName().equals(weapon.getName())) {

        } else {
            this.weapon = weapon;
        }

    }

    public boolean equip(Weapon weapon) {
        // 1. On vérifie si l'objet arme est déjà utilisé par quelqu'un d'autre
        if (weapon.isTaken()) {
            return false;
        }

        if (this.weapon != null && this.weapon.getName().equals(weapon.getName())) {
            return false;
        }

        setWeapon(weapon);
        weapon.setTaken(true); // <--- MARQUE L'ARME COMME PRISE

        System.out.println(this.getName() + " has been equipped with a " + this.weapon.getName() + ".");
        return true;
    }

    public boolean attack(Fighter target) {
        // --- 1. LES VÉRIFICATIONS (Indispensable !) ---

        // Condition si mort
        if (this.getHp() <= 0)
            return false;

        // Condition si pas d'arme (évite le crash)
        if (this.weapon == null) {
            System.out.println(this.getName() + ": Hey, this is crazy. I'm not going to fight this empty-handed.");
            return false;
        }

        // Vérification de la portée (uniquement pour la mêlée)
        if (this.weapon.isMelee() && this.getCloseTarget() != target) {
            System.out.println(this.getName() + ": I'm too far away from " + target.getName() + ".");
            return false;
        }

        // Vérification des AP
        if (this.getAp() < this.weapon.getApcost()) {
            return false; // Pas assez d'AP pour attaquer
        }

        // --- 2. L'EXÉCUTION (L'ordre exact attendu par le test) ---

        // A. Message d'attaque avec POINT FINAL
        System.out.println(this.getName() + " attacks " + target.getName() + " with a " + this.weapon.getName() + ".");

        // B. Appel du son de l'arme (PIOU / SBAM)
        this.weapon.attack();

        // C. Application des dégâts
        target.receiveDamage(this.weapon.getDamage());

        // D. Déduction des AP
        this.ap -= this.weapon.getApcost();

        return true;
    }

}