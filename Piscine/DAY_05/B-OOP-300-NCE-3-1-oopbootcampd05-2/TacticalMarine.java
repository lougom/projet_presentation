/* -------------------------------------------------------------------------- */
/*                             TacticalMarine.java                            */
/* -------------------------------------------------------------------------- */
public class TacticalMarine extends SpaceMarine {
    TacticalMarine(String name) {
        super(name, 100, 20);
        System.out.println(name + " on duty.");
        equip(new PlasmaRifle());
    }

    public void recoverAP() {
        this.ap += 12;
        if (this.ap > 50) {
            this.ap = 50;

        }

    }

}
