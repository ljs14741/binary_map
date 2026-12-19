package com.example.map.service;

import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.MonthDay;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class BirthFlavorService {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDate MIN_BIRTH = LocalDate.of(1920, 1, 1);
    /** 입춘 근처. 그 전이면 전년도 띠. */
    private static final MonthDay LICHUN = MonthDay.of(2, 4);

    private static final MonthDay[] STAR_STARTS = {
            MonthDay.of(1, 20),
            MonthDay.of(2, 19),
            MonthDay.of(3, 21),
            MonthDay.of(4, 20),
            MonthDay.of(5, 21),
            MonthDay.of(6, 22),
            MonthDay.of(7, 23),
            MonthDay.of(8, 23),
            MonthDay.of(9, 23),
            MonthDay.of(10, 23),
            MonthDay.of(11, 22),
            MonthDay.of(12, 22)
    };

    private static final String[] STAR_SIGNS = {
            "물병", "물고기", "양", "황소", "쌍둥이", "게",
            "사자", "처녀", "천칭", "전갈", "사수", "염소"
    };

    private static final String[] STAR_EMOJIS = {
            "🏺", "🐟", "🐏", "🐂", "👯", "🦀",
            "🦁", "🌸", "⚖️", "🦂", "🏹", "🐐"
    };

    /** 0불 1흙 2바람 3물 */
    private static final int[] STAR_ELEMENT = {
            2, 3, 0, 1, 2, 3,
            0, 1, 2, 3, 0, 1
    };

    private static final int[][] SAMHAP = {
            {8, 0, 4},
            {2, 6, 10},
            {5, 9, 1},
            {11, 3, 7}
    };

    private static final int[] YUKHAP_PARTNER = {1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2};

    public LocalDate requireBirthDate(LocalDate birthDate) {
        if (birthDate == null) {
            throw new IllegalArgumentException("생년월일을 적어 주세요.");
        }
        LocalDate today = LocalDate.now(SEOUL);
        if (birthDate.isAfter(today)) {
            throw new IllegalArgumentException("생년월일을 확인해 주세요.");
        }
        if (birthDate.isBefore(MIN_BIRTH)) {
            throw new IllegalArgumentException("생년월일을 확인해 주세요.");
        }
        return birthDate;
    }

    public BirthProfile profile(LocalDate birthDate) {
        if (birthDate == null) {
            return null;
        }
        ZodiacAnimal animal = animalOf(birthDate);
        return new BirthProfile(
                animal,
                animal.displayName(),
                animal.emoji(),
                starSignOf(birthDate),
                starEmojiOf(birthDate)
        );
    }

    public ZodiacAnimal animalOf(LocalDate birthDate) {
        int year = birthDate.getYear();
        if (MonthDay.from(birthDate).isBefore(LICHUN)) {
            year -= 1;
        }
        return ZodiacAnimal.fromIndex(year - 4);
    }

    public String starEmojiOf(LocalDate birthDate) {
        int index = indexOfSign(starSignOf(birthDate));
        return index < 0 ? "" : STAR_EMOJIS[index];
    }

    public String starSignOf(LocalDate birthDate) {
        MonthDay day = MonthDay.from(birthDate);
        if (day.isBefore(STAR_STARTS[0])) {
            return STAR_SIGNS[11];
        }
        String sign = STAR_SIGNS[11];
        for (int i = 0; i < STAR_STARTS.length; i++) {
            if (!day.isBefore(STAR_STARTS[i])) {
                sign = STAR_SIGNS[i];
            }
        }
        return sign;
    }

    public AnimalFit fit(ZodiacAnimal left, ZodiacAnimal right) {
        if (left == null || right == null) {
            return null;
        }
        int a = left.ordinal();
        int b = right.ordinal();
        if (a == b) {
            return AnimalFit.SAME;
        }
        if ((a + 6) % 12 == b) {
            return AnimalFit.CLASH;
        }
        for (int[] group : SAMHAP) {
            if (inGroup(group, a) && inGroup(group, b)) {
                return AnimalFit.SAMHAP;
            }
        }
        if (YUKHAP_PARTNER[a] == b) {
            return AnimalFit.YUKHAP;
        }
        return AnimalFit.NEUTRAL;
    }

    public StarFit starFit(String leftSign, String rightSign) {
        if (leftSign == null || rightSign == null) {
            return null;
        }
        int left = indexOfSign(leftSign);
        int right = indexOfSign(rightSign);
        if (left < 0 || right < 0) {
            return null;
        }
        if (left == right) {
            return StarFit.SAME;
        }
        int e1 = STAR_ELEMENT[left];
        int e2 = STAR_ELEMENT[right];
        if (e1 == e2) {
            return StarFit.HARMONY;
        }
        if (e1 % 2 == e2 % 2) {
            return StarFit.HARMONY;
        }
        if (e1 + e2 == 3) {
            return StarFit.CLASH;
        }
        return StarFit.NEUTRAL;
    }

    /**
     * 한 지도 친구들의 멘트를 targets 순서대로 고름.
     * 같은 등급에서 이미 나온 줄이면 풀의 다음 줄로 밀어서 겹치지 않게 하고, 풀을 다 쓰면 그때부터 반복.
     * 앞사람 멘트는 뒤에 누가 들어와도 안 바뀌니 들어온 순서로 넘겨야 함.
     */
    public List<String> rankComments(LocalDate hostBirth, List<CommentTarget> targets) {
        Map<RelationLabel, Set<Integer>> used = new EnumMap<>(RelationLabel.class);
        List<String> comments = new ArrayList<>(targets.size());
        for (CommentTarget target : targets) {
            if (target.label() == null) {
                comments.add(null);
                continue;
            }
            String[] pool = FlavorCopy.lines(target.label());
            Set<Integer> taken = used.computeIfAbsent(target.label(), key -> new HashSet<>());
            if (taken.size() >= pool.length) {
                taken.clear();
            }
            int index = FlavorCopy.startIndex(seedOf(target, hostBirth), pool.length);
            while (taken.contains(index)) {
                index = (index + 1) % pool.length;
            }
            taken.add(index);
            comments.add(pool[index]);
        }
        return comments;
    }

    /** 같은 사람은 늘 같은 출발 줄: 친구 이름|주인 생일|친구 생일 */
    private String seedOf(CommentTarget target, LocalDate hostBirth) {
        return String.join("|",
                nullToEmpty(target.name()),
                hostBirth == null ? "" : hostBirth.toString(),
                target.birthDate() == null ? "" : target.birthDate().toString());
    }

    public String animalExplain(BirthProfile host, BirthProfile guest) {
        if (host == null || guest == null) {
            return null;
        }
        AnimalFit animal = fit(host.animal(), guest.animal());
        if (animal == null) {
            return null;
        }
        String left = host.animalName();
        String right = guest.animalName();
        return switch (animal) {
            case SAME -> "둘 다 " + left + "띠라 잘 맞아요";
            case SAMHAP, YUKHAP -> Josa.of(left, "이랑 ", "랑 ") + Josa.of(right, "은 ", "는 ") + "잘 맞는 띠예요";
            case NEUTRAL -> Josa.of(left, "이랑 ", "랑 ") + Josa.of(right, "은 ", "는 ") + "그냥 그런 띠예요";
            case CLASH -> Josa.of(left, "이랑 ", "랑 ") + Josa.of(right, "은 ", "는 ") + "잘 안 맞는 띠예요";
        };
    }

    public String starExplain(BirthProfile host, BirthProfile guest) {
        if (host == null || guest == null) {
            return null;
        }
        StarFit star = starFit(host.starSign(), guest.starSign());
        if (star == null) {
            return null;
        }
        String left = host.starSign();
        String right = guest.starSign();
        return switch (star) {
            case SAME -> "둘 다 " + left + "자리라 잘 맞아요";
            case HARMONY -> Josa.of(left, "이랑 ", "랑 ") + Josa.of(right, "은 ", "는 ") + "잘 맞는 별자리예요";
            case NEUTRAL -> Josa.of(left, "이랑 ", "랑 ") + Josa.of(right, "은 ", "는 ") + "그냥 그런 별자리예요";
            case CLASH -> Josa.of(left, "이랑 ", "랑 ") + Josa.of(right, "은 ", "는 ") + "잘 안 맞는 별자리예요";
        };
    }

    private String nullToEmpty(String value) {
        return value == null ? "" : value;
    }

    private int indexOfSign(String sign) {
        for (int i = 0; i < STAR_SIGNS.length; i++) {
            if (STAR_SIGNS[i].equals(sign)) {
                return i;
            }
        }
        return -1;
    }

    private boolean inGroup(int[] group, int index) {
        for (int value : group) {
            if (value == index) {
                return true;
            }
        }
        return false;
    }

    public record BirthProfile(
            ZodiacAnimal animal,
            String animalName,
            String animalEmoji,
            String starSign,
            String starEmoji
    ) {
        public String starText() {
            if (starSign == null || starSign.isBlank()) {
                return "";
            }
            if (starEmoji == null || starEmoji.isBlank()) {
                return starSign;
            }
            return starEmoji + " " + starSign;
        }
    }

    public record CommentTarget(String name, LocalDate birthDate, RelationLabel label) {
    }
}
