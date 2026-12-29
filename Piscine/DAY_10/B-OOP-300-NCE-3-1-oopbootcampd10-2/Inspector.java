/* -------------------------------------------------------------------------- */
/*                               Inspector.java                               */
/* -------------------------------------------------------------------------- */


public class Inspector <T> {
    private Class<T> inspectedClass;

    public Inspector(Class<T> inspectedClass) {
        this.inspectedClass = inspectedClass;
    }

    public void displayInformations() {
        System.out.println("Information of the \"" + inspectedClass.getName() + "\" class:");
        System.out.println("Superclass: " + (inspectedClass.getSuperclass() != null ? inspectedClass.getSuperclass().getName() : "None"));
        
        java.lang.reflect.Method[] methods = inspectedClass.getDeclaredMethods();
        System.out.println(methods.length + " methods:");
        for (java.lang.reflect.Method method : methods) {
            System.out.println("- " + method.getName());
        }

        java.lang.reflect.Field[] fields = inspectedClass.getDeclaredFields();
        System.out.println(fields.length + " fields:");
        for (java.lang.reflect.Field field : fields) {
            System.out.println("- " + field.getName());
        }
    }

    public T createInstance() throws Exception {
        return inspectedClass.getDeclaredConstructor().newInstance();
    }
}