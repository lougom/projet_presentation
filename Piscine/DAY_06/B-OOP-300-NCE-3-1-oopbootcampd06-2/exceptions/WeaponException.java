/* -------------------------------------------------------------------------- */
/*                                Warrior.java                                */
/* -------------------------------------------------------------------------- */
public class WeaponException extends Exception {
    // Le constructeur appelle 'super' pour envoyer le message à la classe Exception
    // de Java
    public WeaponException(String message) {
        super(message);
    }

    public void attack(String weapon) throws WeaponException {
        if (weapon == null || weapon.isEmpty()) {
            throw new WeaponException(this.name + ": I refuse to fight with my bare hands.");
        }
        System.out.println(this.name + ": Rrrrrrrrr.... ");
    }

}
