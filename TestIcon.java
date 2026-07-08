import javax.swing.filechooser.FileSystemView;
import javax.swing.Icon;
import java.io.File;
import java.awt.image.BufferedImage;
import java.awt.Graphics2D;
import javax.imageio.ImageIO;
import java.io.ByteArrayOutputStream;
import java.util.Base64;

public class TestIcon {
    public static void main(String[] args) {
        try {
            File f = new File("C:\\Windows\\explorer.exe");
            Icon icon = FileSystemView.getFileSystemView().getSystemIcon(f);
            System.out.println("Icon: " + icon);
            if (icon != null) {
                BufferedImage image = new BufferedImage(icon.getIconWidth(), icon.getIconHeight(), BufferedImage.TYPE_INT_ARGB);
                Graphics2D g = image.createGraphics();
                icon.paintIcon(null, g, 0, 0);
                g.dispose();
                ByteArrayOutputStream baos = new ByteArrayOutputStream();
                ImageIO.write(image, "png", baos);
                String base64 = Base64.getEncoder().encodeToString(baos.toByteArray());
                System.out.println("data:image/png;base64," + base64.substring(0, 50) + "...");
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
