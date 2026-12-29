/* -------------------------------------------------------------------------- */
/*                                 Gecko.java                                 */
/* -------------------------------------------------------------------------- */
public class Gecko {
    // Création de l'attribut name
    private String name;
    private int age;
    private int energy;

    public Gecko() {
        this.name = "Unknown"; // assigne "Unknown" par défaut
        this.energy = 100; // assigne 100 par défaut
        System.out.println("Hello!");
    }

    // pour this
    public Gecko(String name) {
        this.name = name;
        this.energy = 100;
        System.out.println("Hello " + name + "!");

    }

    public Gecko(String name, int age) {
        this.name = name;
        this.age = age;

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

    public void eat(String arg) {
        switch (arg.toLowerCase()) {
            case "meat":
                System.out.println("Yummy!");
                setEnergy(this.energy + 10);
                break;
            case "vegetable":
                System.out.println("Erk!");
                setEnergy(this.energy - 10);
                break;
            default:
                System.out.println("I can't eat this!");
                break;
        }
    }

    public void setEnergy(int arg) {
        if (arg < 0) {
            this.energy = 0;

        } else if (arg > 100) {
            this.energy = 100;

        } else {
            this.energy = arg;
        }
    }

    public int getEnergy() {
        return this.energy;

    }

    public void work() {
        if (this.energy > 24) {
            System.out.println("I'm working T.T");
            setEnergy(this.energy - 9);
        }
        if (this.energy <= 24) {
            System.out.println("Heyyy I'm too sleepy, better take a nap!");
            setEnergy(this.energy + 50);
        }
    }
}
