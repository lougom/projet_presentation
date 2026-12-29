/* -------------------------------------------------------------------------- */
/*                                  Mage.java                                 */
/* -------------------------------------------------------------------------- */
public class Mage extends WeaponException {

    @Override
    public void attack(String weapon) throws WeaponException {
        super.attack(weapon);

        if (weapon.equals("magic") || weapon.equals("wand")) {
            System.out.println(name + ": Feel the power of my " + weapon + "!");
        } else {
            throw new WeaponException(name + ": I don't need this stupid " + weapon + "! Don't misjudge my powers!");
        }
    }

}
