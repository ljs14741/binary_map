package com.example.map.service;

import java.awt.geom.Path2D;
import java.awt.geom.Point2D;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 화면 지도와 같은 static/img/korea-map.svg 의 시군구 경계를 Java2D 도형으로 읽음. 카톡 미리보기(og.png)에 지도를 그리려고 씀
 * SVG path 는 "M x y x y ... Z" 직선뿐이라 정규식으로 충분함. 처음 한 번만 읽고 계속 씀
 */
public final class KoreaMapShape {

    public static final double WIDTH = 800;
    public static final double HEIGHT = 759;

    private static final Pattern PATH = Pattern.compile("<path\\s+([^>]*?)\\s*/?>");
    private static final Pattern ATTR = Pattern.compile("([\\w-]+)=\"([^\"]*)\"");
    private static final Pattern TOKEN = Pattern.compile("[MZ]|-?\\d+(?:\\.\\d+)?");

    private static volatile KoreaMapShape instance;

    private final Map<String, Land> lands;
    private final Map<String, String> aliases;

    private KoreaMapShape(Map<String, Land> lands, Map<String, String> aliases) {
        this.lands = lands;
        this.aliases = aliases;
    }

    /** 시군구 한 곳. code 는 시군구 코드, center 는 핀을 꽂을 점(면적 무게중심) */
    public record Land(String code, String sidoCode, Path2D.Double shape, Point2D.Double center) {
    }

    public static KoreaMapShape get() {
        KoreaMapShape current = instance;
        if (current == null) {
            synchronized (KoreaMapShape.class) {
                current = instance;
                if (current == null) {
                    current = load();
                    instance = current;
                }
            }
        }
        return current;
    }

    public List<Land> lands() {
        return List.copyOf(lands.values());
    }

    /** 사람 기록의 시군구 코드로 땅을 찾음. 합쳐진 옛 코드(data-alias)도 받음 */
    public Land find(String code) {
        if (code == null || code.isBlank()) {
            return null;
        }
        Land direct = lands.get(code);
        if (direct != null) {
            return direct;
        }
        String alias = aliases.get(code);
        return alias == null ? null : lands.get(alias);
    }

    private static KoreaMapShape load() {
        String svg;
        try (InputStream in = KoreaMapShape.class.getResourceAsStream("/static/img/korea-map.svg")) {
            if (in == null) {
                return new KoreaMapShape(Collections.emptyMap(), Collections.emptyMap());
            }
            svg = new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException exception) {
            return new KoreaMapShape(Collections.emptyMap(), Collections.emptyMap());
        }
        Map<String, Land> lands = new LinkedHashMap<>();
        Map<String, String> aliases = new LinkedHashMap<>();
        Matcher path = PATH.matcher(svg);
        while (path.find()) {
            Map<String, String> attrs = new LinkedHashMap<>();
            Matcher attr = ATTR.matcher(path.group(1));
            while (attr.find()) {
                attrs.put(attr.group(1), attr.group(2));
            }
            String code = attrs.get("data-code");
            String d = attrs.get("d");
            if (code == null || d == null || !String.valueOf(attrs.get("class")).contains("sido-land")) {
                continue;
            }
            Path2D.Double shape = parse(d);
            lands.put(code, new Land(code, attrs.getOrDefault("data-sido", ""), shape, center(d)));
            String alias = attrs.get("data-alias");
            if (alias != null) {
                for (String old : alias.split(",")) {
                    aliases.put(old.trim(), code);
                }
            }
        }
        return new KoreaMapShape(Collections.unmodifiableMap(lands), Collections.unmodifiableMap(aliases));
    }

    private static Path2D.Double parse(String d) {
        Path2D.Double shape = new Path2D.Double(Path2D.WIND_EVEN_ODD);
        Matcher token = TOKEN.matcher(d);
        boolean move = false;
        Double x = null;
        while (token.find()) {
            String t = token.group();
            if ("M".equals(t)) {
                move = true;
            } else if ("Z".equals(t)) {
                shape.closePath();
            } else if (x == null) {
                x = Double.parseDouble(t);
            } else {
                double y = Double.parseDouble(t);
                if (move) {
                    shape.moveTo(x, y);
                    move = false;
                } else {
                    shape.lineTo(x, y);
                }
                x = null;
            }
        }
        return shape;
    }

    /** 가장 큰 고리의 면적 무게중심. 섬이 많은 곳도 본토 쪽에 핀이 꽂히게 */
    private static Point2D.Double center(String d) {
        List<List<double[]>> rings = new ArrayList<>();
        List<double[]> ring = null;
        Matcher token = TOKEN.matcher(d);
        Double x = null;
        while (token.find()) {
            String t = token.group();
            if ("M".equals(t)) {
                ring = new ArrayList<>();
                rings.add(ring);
            } else if (!"Z".equals(t) && ring != null) {
                if (x == null) {
                    x = Double.parseDouble(t);
                } else {
                    ring.add(new double[]{x, Double.parseDouble(t)});
                    x = null;
                }
            }
        }
        double bestArea = -1;
        Point2D.Double best = new Point2D.Double(WIDTH / 2, HEIGHT / 2);
        for (List<double[]> points : rings) {
            double area = 0;
            double cx = 0;
            double cy = 0;
            for (int i = 0; i < points.size(); i++) {
                double[] a = points.get(i);
                double[] b = points.get((i + 1) % points.size());
                double cross = a[0] * b[1] - b[0] * a[1];
                area += cross;
                cx += (a[0] + b[0]) * cross;
                cy += (a[1] + b[1]) * cross;
            }
            if (Math.abs(area) > bestArea && area != 0) {
                bestArea = Math.abs(area);
                best = new Point2D.Double(cx / (3 * area), cy / (3 * area));
            }
        }
        return best;
    }
}
