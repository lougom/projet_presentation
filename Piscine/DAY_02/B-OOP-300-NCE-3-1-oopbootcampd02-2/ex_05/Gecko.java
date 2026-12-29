/* -------------------------------------------------------------------------- */
/*                                 Gecko.java                                 */
/* -------------------------------------------------------------------------- */
public class Gecko {
    // Création de l'attribut name
    private String name;
    private int age;

    public Gecko() {
        this.name = "Unknown"; // assigne "Unknown" par défaut
        System.out.println("Hello!");
    }

    // pour this
    public Gecko(String name) {
        this.name = name;

        System.out.println("Hello " + name + "!");

    }

    public void setAge(int age) {
        this.age = age;

    }

    // Méthode : public String getName
    public String getName() {
        return this.name;
    }
    // Création de la méthode getAge()
    // Attribution d'un INT pour la méthode getAge Pour le return this.age;
    public int getAge() {
        return this.age;
    }
    
    // Création de la méthode hello 
    // Attribution du String Pour l'argument (String name2)
    public void hello(String name2) {
        System.out.println("Hello " + name2 + ", I'm " + name + "!");
    }

    public void hello(int arge) {
        for (int i = 0; i < arge; i++) {
            System.out.println("Hello, I'm " + name + "!");

        }
    }
    
    public void status() {
        switch (this.age) {
            case 0:
            System.out.println("Unborn Gecko");
            break;
            case 1,
            2:
            System.out.println("Baby Gecko");
            break;
            case 3,
            4,
            5,
            6,
            7,
            8,
            9,
            10:
            System.out.println("Adult Gecko");
            break;
            case 11,
            12,
            13:
            System.out.println("Old Gecko");
            break;
            default:
            System.out.println("Impossible Gecko");
            break;
            
        }
    }
}