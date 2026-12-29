import java.util.Arrays;
public class Panini extends Sandwich {
    public Panini() {
        setVegetarian(true);
        setIngredients(Arrays.asList("tomato", "salad", "cucumber", "avocado", "cheese"));
    }
    @Override public float getPrice() { return 3.50f; }
    @Override public int getCalories() { return 120; }
}
