public class ObserverDemo {
    public static void main(String[] args) {
        Subject newsAgency = new Subject();

        Observer obs1 = new ConcreteObserver("Subscriber 1");
        Observer obs2 = new ConcreteObserver("Subscriber 2");
        Observer obs3 = new ConcreteObserver("Subscriber 3");

        newsAgency.attach(obs1);
        newsAgency.attach(obs2);
        newsAgency.attach(obs3);

        newsAgency.notifyObservers("Breaking News: Design Patterns are awesome!");

        newsAgency.detach(obs2);

        newsAgency.notifyObservers("Update: Observer pattern is now implemented!");
    }
}
