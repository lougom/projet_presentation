import java.util.*;

public class Stock {
    private Map<Class<? extends Food>, Integer> stock = new HashMap<>();

    public Stock() {
        // On utilise Arrays.asList au lieu d'un tableau pour éviter l'erreur de type générique
        List<Class<? extends Food>> products = Arrays.asList(
            FrenchBaguette.class, 
            SoftBread.class, 
            AppleSmoothie.class, 
            Coke.class, 
            HamSandwich.class, 
            Panini.class, 
            Cookie.class, 
            CheeseCake.class
        );

        for (Class<? extends Food> p : products) {
            stock.put(p, 100);
        }
    }

    public int getNumberOf(Class<? extends Food> foodClass) throws NoSuchFoodException {
        if (!stock.containsKey(foodClass)) {
            throw new NoSuchFoodException("No such food type: " + foodClass.getSimpleName());
        }
        return stock.get(foodClass);
    }

    public boolean add(Class<? extends Food> foodClass) throws NoSuchFoodException {
        if (!stock.containsKey(foodClass)) {
            throw new NoSuchFoodException("No such food type: " + foodClass.getSimpleName());
        }
        stock.put(foodClass, stock.get(foodClass) + 1);
        return true;
    }

    public boolean remove(Class<? extends Food> foodClass) throws NoSuchFoodException {
        if (!stock.containsKey(foodClass)) {
            throw new NoSuchFoodException("No such food type: " + foodClass.getSimpleName());
        }
        int current = stock.get(foodClass);
        if (current <= 0) return false;
        stock.put(foodClass, current - 1);
        return true;
    }
}
