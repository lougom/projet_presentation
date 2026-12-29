public abstract class Menu<T extends Food, U extends Food> implements Food {
    private final T drink;
    private final U meal;

    public Menu(T drink, U meal) {
        this.drink = drink;
        this.meal = meal;
    }

    public T getDrink() { return drink; }
    public U getMeal() { return meal; }

    @Override
    public float getPrice() {
        return (drink.getPrice() + meal.getPrice()) * 0.90f; // Réduction de 10%
    }

    @Override
    public int getCalories() {
        return drink.getCalories() + meal.getCalories();
    }
}
