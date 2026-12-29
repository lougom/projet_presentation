/* -------------------------------------------------------------------------- */
/*                                Warrior.java                                */
/* -------------------------------------------------------------------------- */
public class Warrior extends WeaponException {


    @Override
    public void attack(String weapon) throws WeaponException {
        // On appelle d'abord l'attaque du parent (qui vérifie si c'est vide)
        super.attack(weapon);

        if (weapon.equals("hammer") || weapon.equals("sword")) {
            System.out.println(name + ": I'll crush you with my " + weapon + "!");
        } else {
            // Si l'arme n'est pas valide pour un guerrier, on lance l'exception
            throw new WeaponException(name + ": A " + weapon + "?? What should I do with this?!");
        }
    }

}
