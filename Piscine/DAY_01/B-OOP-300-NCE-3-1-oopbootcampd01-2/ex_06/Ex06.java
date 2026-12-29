/**
 * Ex06.java
 */
class Ex06 {
    public static void sequence(int nbr) {
        String current = "1"; 
        System.out.println(current);

        for (int i = 0; i < nbr; i++) {
            String next = "";
            int count = 1;

            for (int j = 0; j < current.length(); j++) {
                if (j + 1 < current.length() && current.charAt(j) == current.charAt(j + 1)) {
                    count++;
                } else {
                    next += count + "" + current.charAt(j);
                    count = 1;
                }
            }
            current = next;
            System.out.println(current);
        }
    }

}
