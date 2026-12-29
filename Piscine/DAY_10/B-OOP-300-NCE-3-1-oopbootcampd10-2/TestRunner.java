import java.lang.reflect.Method;

public class TestRunner {
    public void runTests(Class<?> clazz) {
        try {
            Object instance = clazz.getDeclaredConstructor().newInstance();
            
            // BeforeClass
            for (Method method : clazz.getDeclaredMethods()) {
                if (method.isAnnotationPresent(BeforeClass.class)) {
                    method.invoke(instance);
                }
            }

            for (Method method : clazz.getDeclaredMethods()) {
                if (method.isAnnotationPresent(Test.class)) {
                    Test testAnnotation = method.getAnnotation(Test.class);
                    if (testAnnotation.enabled()) {
                        
                        // Before
                        for (Method beforeMethod : clazz.getDeclaredMethods()) {
                            if (beforeMethod.isAnnotationPresent(Before.class)) {
                                beforeMethod.invoke(instance);
                            }
                        }

                        System.out.println("Running test: " + testAnnotation.name());
                        method.invoke(instance);

                        // After
                        for (Method afterMethod : clazz.getDeclaredMethods()) {
                            if (afterMethod.isAnnotationPresent(After.class)) {
                                afterMethod.invoke(instance);
                            }
                        }
                    }
                }
            }

            // AfterClass
            for (Method method : clazz.getDeclaredMethods()) {
                if (method.isAnnotationPresent(AfterClass.class)) {
                    method.invoke(instance);
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
