/* -------------------------------------------------------------------------- */
/*                                Fighter.java                                */
/* -------------------------------------------------------------------------- */

interface Fighter {
    // Abstract method to calculate the area
    boolean equip(Weapon weapon);

    boolean attack(Fighter target);

    void receiveDamage(int iint);

    boolean moveCloseTo(Fighter fighter);

    void recoverAP();

    String getName();
    

    int getAp();

    int getHp();
}
