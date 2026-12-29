public class CompositeDemo {
    public static void main(String[] args) {
        File file1 = new File("resume.pdf");
        File file2 = new File("photo.jpg");
        Folder folder1 = new Folder("My Documents");
        folder1.addComponent(file1);
        folder1.addComponent(file2);

        File file3 = new File("notes.txt");
        Folder folder2 = new Folder("Root");
        folder2.addComponent(folder1);
        folder2.addComponent(file3);

        folder2.showDetails();
    }
}
