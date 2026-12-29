/* -------------------------------------------------------------------------- */
/*                                 Animal.java                                */
/* -------------------------------------------------------------------------- */

public class Animal {
    // ex 1
    private String name;
    private int legs;
    private Type type;
    // ex 2
    private static int numberOfAnimals;
    private static int numberOfMammals;
    private static int numberOfFish;
    private static int numberOfBirds;

    protected enum Type {
        MAMMAL, FISH, BIRD
    };

    protected Animal(String name, int number_of_legs, Type type) {
        this.name = name;
        legs = number_of_legs;
        this.type = type;

        // ex2
        numberOfAnimals++;
        if (type == Type.MAMMAL) {
            numberOfMammals++;
        } else if (type == Type.FISH) {
            numberOfFish++;
        } else if (type == Type.BIRD) {
            numberOfBirds++;
        }
        // ex2^
        System.out.println("My name is " + name + " and I am a " + type.name().toLowerCase() + "!");

    }

    public String getName() {
        return this.name;

    }

    public int getLegs() {
        return this.legs;

    }

    public String getType() {
        return this.type.name().toLowerCase();

    }

    public static int getNumberOfMammals() {
        String verb = (numberOfMammals == 1) ? "is" : "are";
        String noun = (numberOfMammals == 1) ? "mammal" : "mammals";
        System.out.println("There " + verb + " currently " + numberOfMammals + " " + noun + " in our world.");
        return numberOfMammals;
    }

    public static int getNumberOfFish() {
        String verb = (numberOfFish == 1) ? "is" : "are";
        // Note : le pluriel de fish reste fish selon le sujet
        System.out.println("There " + verb + " currently " + numberOfFish + " fish in our world.");
        return numberOfFish;
    }

    public static int getNumberOfBirds() {
        String verb = (numberOfBirds == 1) ? "is" : "are";
        String noun = (numberOfBirds == 1) ? "bird" : "birds";
        System.out.println("There " + verb + " currently " + numberOfBirds + " " + noun + " in our world.");
        return numberOfBirds;
    }

    public static int getNumberOfAnimals() {
        switch (numberOfAnimals) {
            case 0:
                System.out.println("There are currently 0 animals in our world.");
                return numberOfAnimals;
            case 1:
                System.out.println("There is currently 1 animal in our world.");
                return numberOfAnimals;

            default:
                System.out.println("There are currently " + numberOfAnimals + " animals in our world.");
                return numberOfAnimals;

        }

    }

}
