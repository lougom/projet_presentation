public class Coke extends Drink {
    public Coke() { setACan(true); }
    @Override public float getPrice() { return 1.20f; }
    @Override public int getCalories() { return 105; }
}
