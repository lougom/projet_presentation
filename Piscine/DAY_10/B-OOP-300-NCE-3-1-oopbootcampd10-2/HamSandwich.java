import java.util.Arrays;
public class HamSandwich extends Sandwich {
    public HamSandwich() {
        setVegetarian(false);
        setIngredients(Arrays.asList("tomato", "salad", "cheese", "ham", "butter"));
    }
    @Override public float getPrice() { return 4.00f; }
    @Override public int getCalories() { return 230; }
}
