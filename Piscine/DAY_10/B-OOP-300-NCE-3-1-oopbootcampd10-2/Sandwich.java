/* -------------------------------------------------------------------------- */
/*                                Sandwich.java                               */
/* -------------------------------------------------------------------------- */

import java.util.List;
public abstract class Sandwich implements Food {
    private boolean vegetarian = false;
    private List<String> ingredients;
    public boolean isVegetarian() { return vegetarian; }
    public void setVegetarian(boolean vegetarian) { this.vegetarian = vegetarian; }
    public List<String> getIngredients() { return ingredients; }
    public void setIngredients(List<String> ingredients) { this.ingredients = ingredients; }
}
