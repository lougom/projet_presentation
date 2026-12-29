/* -------------------------------------------------------------------------- */
/*                                  Unit.java                                 */
/* -------------------------------------------------------------------------- */
abstract class Unit implements Fighter {
    protected String name;
    protected int hp;
    protected int ap;
    protected Fighter closeTarget;

    protected Unit(String name, int hp, int ap) {
        this.name = name;
        this.hp = hp;
        this.ap = ap;

    }

    @Override
    public String getName() {
        return this.name;

    }

    @Override
    public int getHp() {
        return this.hp;

    }

    @Override
    public int getAp() {
        return this.ap;

    }

    public Fighter getCloseTarget() {
        return this.closeTarget;

    }

    public void receiveDamage(int dm) {
        this.hp -= dm;
        if (this.hp <= 0) {
            hp = 0;

        }
    }

    public boolean moveCloseTo(Fighter fighter) {
        if (this.hp <= 0) return false;
        if (this == fighter) {
            return false;
        } else if (this.closeTarget == fighter) {
            return false;
        } else {
            this.closeTarget = fighter;
            System.out.println(this.name + " is moving closer to " + fighter.getName()+".");
            return true;

        }

    }

    public void recoverAP() {
        this.ap += 7;

        if (this.ap > 50) {
            this.ap = 50;

        }
    }

}
