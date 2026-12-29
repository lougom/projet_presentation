import java.util.*;

public class CustomerOrder {
    private List<Food> items = new ArrayList<>();
    private Stock stock;

    public CustomerOrder(Stock stock) {
        this.stock = stock;
    }

    public boolean addItem(Food food) {
        try {
            if (stock.remove(food.getClass())) {
                items.add(food);
                return true;
            }
        } catch (NoSuchFoodException e) { System.out.println(e.getMessage()); }
        return false;
    }

    public boolean removeItem(Food food) {
        if (items.remove(food)) {
            try { stock.add(food.getClass()); } catch (NoSuchFoodException e) { }
            return true;
        }
        return false;
    }

    public float getPrice() {
        float total = 0;
        for (Food f : items) total += f.getPrice();
        return total;
    }

    public boolean addMenu(Menu menu) {
        try {
            // On vérifie d'abord si on a les deux articles en stock
            if (stock.getNumberOf(menu.getDrink().getClass()) > 0 && 
                stock.getNumberOf(menu.getMeal().getClass()) > 0) {
                
                stock.remove(menu.getDrink().getClass());
                stock.remove(menu.getMeal().getClass());
                items.add(menu);
                return true;
            }
        } catch (NoSuchFoodException e) { System.out.println(e.getMessage()); }
        return false;
    }

    public boolean removeMenu(Menu menu) {
        if (items.remove(menu)) {
            try {
                stock.add(menu.getDrink().getClass());
                stock.add(menu.getMeal().getClass());
            } catch (NoSuchFoodException e) { }
            return true;
        }
        return false;
    }

    public void printOrder() {
        System.out.println("Your order is composed of:");
        for (Food f : items) {
            if (f instanceof Menu) {
                Menu m = (Menu) f;
                System.out.println("- " + m.getClass().getSimpleName() + " menu (" + m.getPrice() + " euros)");
                System.out.println("  -> drink: " + m.getDrink().getClass().getSimpleName());
                System.out.println("  -> meal: " + m.getMeal().getClass().getSimpleName());
            } else {
                System.out.println("- " + f.getClass().getSimpleName() + " (" + f.getPrice() + " euros)");
            }
        }
        System.out.println("For a total of " + getPrice() + " euros.");
    }
}
