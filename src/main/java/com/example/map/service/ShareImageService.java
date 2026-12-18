package com.example.map.service;

import com.example.map.dto.MapConquest;
import com.example.map.dto.MapPersonView;
import com.example.map.dto.MapView;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.Graphics2D;
import java.awt.GraphicsEnvironment;
import java.awt.GradientPaint;
import java.awt.RenderingHints;
import java.awt.Shape;
import java.awt.geom.AffineTransform;
import java.awt.geom.Ellipse2D;
import java.awt.geom.RoundRectangle2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * 카톡·SNS 미리보기용 1200x630 카드. 왼쪽은 친구들 동네가 칠해진 지도, 오른쪽은 인원·정복도 글자
 * 지도가 있어야 단톡방에서 "나도 저기 찍혀 볼까" 가 생김. 작은 썸네일이라 이름표는 안 그리고 색·핀만
 */
@Service
public class ShareImageService {

    public static final int WIDTH = 1200;
    public static final int HEIGHT = 630;

    private static final Color BG = new Color(0xFF, 0xF4, 0xEA);
    private static final Color INK = new Color(0x2A, 0x1F, 0x1A);
    private static final Color MUTED = new Color(0x8A, 0x74, 0x68);
    private static final Color CARD = new Color(0xFF, 0xFD, 0xF9);
    private static final Color CORAL = new Color(0xFF, 0x7A, 0x59);
    private static final Color PINK = new Color(0xFF, 0x2D, 0x95);
    private static final Color BAR_BG = new Color(0xF0, 0xDD, 0xD0);
    private static final Color PILL = Color.WHITE;

    public byte[] render(MapView view) {
        BufferedImage image = new BufferedImage(WIDTH, HEIGHT, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            paint(g, view);
        } finally {
            g.dispose();
        }
        return toPng(image);
    }

    private static final Color LAND = new Color(0xF7, 0xE2, 0xB8);
    private static final Color LAND_LINE = new Color(196, 148, 82, 70);
    private static final Color HOME = new Color(0xFF, 0xC4, 0x4A);
    private static final Color HOME_LINE = new Color(0xC4, 0x89, 0x10);
    private static final Color GOLD = new Color(0xF5, 0xC5, 0x42);
    private static final Color STAGE = new Color(0xE8, 0xC4, 0x8A);
    private static final List<String> LABEL_RANK = List.of("손절위기짝꿍", "어색짝꿍", "비즈니스짝꿍", "인생짝꿍", "부랄짝꿍");

    private void paint(Graphics2D g, MapView view) {
        g.setColor(BG);
        g.fillRect(0, 0, WIDTH, HEIGHT);
        g.setColor(new Color(255, 168, 140, 70));
        g.fillOval(-180, -160, 520, 380);
        g.setColor(new Color(125, 211, 252, 60));
        g.fillOval(780, -80, 520, 360);
        g.setColor(new Color(52, 211, 153, 40));
        g.fillOval(640, 420, 480, 280);

        paintMap(g, view, 28, 28, 560, HEIGHT - 56);

        int x = 628;
        int colW = WIDTH - x - 52;
        int y = 66;

        g.setFont(font(26, Font.BOLD));
        g.setColor(CORAL);
        g.drawString("짝꿍지도", x, y);
        y += 18;

        String host = view.hostName() == null || view.hostName().isBlank() ? "내" : view.hostName();
        g.setFont(font(50, Font.BOLD));
        g.setColor(INK);
        g.drawString(fit(g, host + "님의", colW), x, y + 46);
        g.drawString("짝꿍지도", x, y + 106);
        y += 136;

        MapConquest conquest = view.conquest();
        String grade = conquest == null || conquest.grade() == null ? "빈 지도" : conquest.grade();
        Integer top = conquest == null ? null : conquest.topPercent();
        g.setFont(font(24, Font.BOLD));
        FontMetrics fm = g.getFontMetrics();
        int pillH = 44;
        int pillPad = 20;
        int pillW = Math.min(colW, fm.stringWidth(grade) + pillPad * 2);
        g.setColor(PILL);
        g.fill(new RoundRectangle2D.Float(x, y, pillW, pillH, 28, 28));
        g.setColor(INK);
        g.drawString(fit(g, grade, pillW - pillPad * 2), x + pillPad, y + 31);
        if (top != null) {
            g.setColor(PINK);
            g.drawString("상위 " + top + "%", x + pillW + 14, y + 31);
        }
        y += 70;

        g.setFont(font(64, Font.BOLD));
        g.setColor(INK);
        g.drawString(view.total() + "명 참여", x, y + 56);
        y += 84;

        int percent = view.conquestPercent();
        int barH = 20;
        g.setColor(BAR_BG);
        g.fill(new RoundRectangle2D.Float(x, y, colW, barH, 20, 20));
        if (percent > 0) {
            int fillW = Math.max(18, Math.round(colW * percent / 100f));
            g.setPaint(new GradientPaint(x, 0, CORAL, x + colW, 0, PINK));
            g.fill(new RoundRectangle2D.Float(x, y, Math.min(colW, fillW), barH, 20, 20));
        }
        y += 44;

        g.setFont(font(24, Font.BOLD));
        g.setColor(MUTED);
        g.drawString(fit(g, view.conquestText(), colW), x, y + 22);
        y += 46;

        String nudge = conquest == null || conquest.inviteNudge() == null ? "" : conquest.inviteNudge();
        if (!nudge.isBlank()) {
            g.setColor(CARD);
            g.fill(new RoundRectangle2D.Float(x, y, colW, 64, 22, 22));
            g.setStroke(new BasicStroke(2f));
            g.setColor(new Color(0xF0, 0xDD, 0xD0));
            g.draw(new RoundRectangle2D.Float(x, y, colW, 64, 22, 22));
            g.setFont(font(22, Font.BOLD));
            g.setColor(INK);
            g.drawString(fit(g, nudge, colW - 36), x + 18, y + 40);
        }

        g.setFont(font(20, Font.BOLD));
        g.setColor(MUTED);
        g.drawString("map.binaryworld.kr", x, HEIGHT - 40);
    }

    /**
     * 화면 지도와 같은 규칙으로 칠함
     * 1. 바다 배경 판 2. 시군구 땅(친구 있는 곳은 가장 많은 궁합 등급 색, 방장 동네는 노랑) 3. 동네마다 핀 하나
     */
    private void paintMap(Graphics2D g, MapView view, int left, int top, int width, int height) {
        // 1.
        RoundRectangle2D.Float card = new RoundRectangle2D.Float(left, top, width, height, 36, 36);
        g.setPaint(new GradientPaint(0, top, new Color(0xB9, 0xDC, 0xE8), 0, top + height, new Color(0xC5, 0xE6, 0xD8)));
        g.fill(card);
        g.setStroke(new BasicStroke(5f));
        g.setColor(STAGE);
        g.draw(card);

        KoreaMapShape map = KoreaMapShape.get();
        if (map.lands().isEmpty()) {
            return;
        }
        double scale = Math.min((width - 24) / KoreaMapShape.WIDTH, (height - 24) / KoreaMapShape.HEIGHT);
        double ox = left + (width - KoreaMapShape.WIDTH * scale) / 2;
        double oy = top + (height - KoreaMapShape.HEIGHT * scale) / 2;
        AffineTransform toCard = new AffineTransform(scale, 0, 0, scale, ox, oy);

        // 2.
        Map<String, List<MapPersonView>> byLand = new HashMap<>();
        if (view.people() != null) {
            for (MapPersonView person : view.people()) {
                KoreaMapShape.Land land = map.find(person.sigunguCode());
                if (land != null) {
                    byLand.computeIfAbsent(land.code(), key -> new ArrayList<>()).add(person);
                }
            }
        }
        KoreaMapShape.Land home = map.find(view.hostSigunguCode());
        Shape oldClip = g.getClip();
        g.clip(card);
        AffineTransform shadow = new AffineTransform(toCard);
        shadow.preConcatenate(AffineTransform.getTranslateInstance(0, 4));
        g.setColor(new Color(176, 128, 60, 110));
        for (KoreaMapShape.Land land : map.lands()) {
            g.fill(shadow.createTransformedShape(land.shape()));
        }
        g.setStroke(new BasicStroke(0.8f));
        for (KoreaMapShape.Land land : map.lands()) {
            Shape shape = toCard.createTransformedShape(land.shape());
            List<MapPersonView> people = byLand.get(land.code());
            boolean isHome = home != null && home.code().equals(land.code());
            Color fill = isHome ? HOME : people != null ? dominantColor(people) : LAND;
            g.setColor(fill);
            g.fill(shape);
            g.setColor(isHome ? HOME_LINE : people != null ? fill.darker() : LAND_LINE);
            g.draw(shape);
        }

        // 3.
        for (Map.Entry<String, List<MapPersonView>> entry : byLand.entrySet()) {
            KoreaMapShape.Land land = map.find(entry.getKey());
            var p = toCard.transform(land.center(), null);
            dot(g, p.getX(), p.getY(), entry.getValue().size() > 2 ? 9 : 7, dominantColor(entry.getValue()));
        }
        if (home != null) {
            var p = toCard.transform(home.center(), null);
            g.setColor(new Color(245, 197, 66, 90));
            g.fill(new Ellipse2D.Double(p.getX() - 18, p.getY() - 18, 36, 36));
            dot(g, p.getX(), p.getY(), 10, GOLD);
        }
        g.setClip(oldClip);
    }

    private static void dot(Graphics2D g, double x, double y, double r, Color color) {
        g.setColor(Color.WHITE);
        g.fill(new Ellipse2D.Double(x - r - 2.5, y - r - 2.5, (r + 2.5) * 2, (r + 2.5) * 2));
        g.setColor(color);
        g.fill(new Ellipse2D.Double(x - r, y - r, r * 2, r * 2));
    }

    /** 그 동네에서 가장 많은 궁합 등급의 색. 같으면 더 좋은 등급 (화면 map-board.js dominantMateColor 와 같은 규칙) */
    private static Color dominantColor(List<MapPersonView> people) {
        Map<String, int[]> tally = new HashMap<>();
        Map<String, String> colors = new HashMap<>();
        for (MapPersonView person : people) {
            boolean reverse = person.reverseScore() > person.score();
            String label = reverse && person.reverseLabel() != null ? person.reverseLabel() : person.label();
            String color = reverse && person.reverseColor() != null ? person.reverseColor() : person.color();
            String key = label == null ? "" : label;
            tally.computeIfAbsent(key, k -> new int[1])[0]++;
            if (color != null) {
                colors.put(key, color);
            }
        }
        String best = tally.keySet().stream()
                .max((a, b) -> tally.get(a)[0] != tally.get(b)[0]
                        ? Integer.compare(tally.get(a)[0], tally.get(b)[0])
                        : Integer.compare(LABEL_RANK.indexOf(a), LABEL_RANK.indexOf(b)))
                .orElse("");
        return parseColor(colors.get(best), CORAL);
    }

    private static Color parseColor(String hex, Color fallback) {
        if (hex == null || !hex.matches("#[0-9a-fA-F]{6}")) {
            return fallback;
        }
        return new Color(Integer.parseInt(hex.substring(1), 16));
    }

    private static String fit(Graphics2D g, String text, int maxWidth) {
        if (text == null) {
            return "";
        }
        if (g.getFontMetrics().stringWidth(text) <= maxWidth) {
            return text;
        }
        String value = text;
        while (value.length() > 1 && g.getFontMetrics().stringWidth(value + "…") > maxWidth) {
            value = value.substring(0, value.length() - 1);
        }
        return value + "…";
    }

    private static Font font(float size, int style) {
        String[] names = {
                "Malgun Gothic",
                "Apple SD Gothic Neo",
                "NanumGothic",
                "Noto Sans CJK KR",
                "Noto Sans KR",
                "SansSerif"
        };
        var available = Arrays.asList(GraphicsEnvironment.getLocalGraphicsEnvironment().getAvailableFontFamilyNames());
        for (String name : names) {
            for (String found : available) {
                if (found.equalsIgnoreCase(name) || found.toLowerCase(Locale.ROOT).contains(name.toLowerCase(Locale.ROOT))) {
                    return new Font(found, style, Math.round(size));
                }
            }
        }
        return new Font(Font.SANS_SERIF, style, Math.round(size));
    }

    private static byte[] toPng(BufferedImage image) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            if (!ImageIO.write(image, "png", out)) {
                throw new IllegalStateException("PNG 인코더를 찾지 못했어요.");
            }
            return out.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("미리보기 이미지를 만들지 못했어요.", exception);
        }
    }
}
