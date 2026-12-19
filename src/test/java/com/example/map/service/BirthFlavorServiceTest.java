package com.example.map.service;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class BirthFlavorServiceTest {

    private final BirthFlavorService service = new BirthFlavorService();

    @Test
    void ratYearStartsAtLichun() {
        assertThat(service.animalOf(LocalDate.of(2020, 2, 4))).isEqualTo(ZodiacAnimal.RAT);
        assertThat(service.animalOf(LocalDate.of(2020, 2, 3))).isEqualTo(ZodiacAnimal.PIG);
        assertThat(service.animalOf(LocalDate.of(2008, 6, 1))).isEqualTo(ZodiacAnimal.RAT);
    }

    @Test
    void starSignsUseTropicalBounds() {
        assertThat(service.starSignOf(LocalDate.of(1999, 1, 19))).isEqualTo("염소");
        assertThat(service.starSignOf(LocalDate.of(1999, 1, 20))).isEqualTo("물병");
        assertThat(service.starSignOf(LocalDate.of(1999, 3, 21))).isEqualTo("양");
        assertThat(service.starSignOf(LocalDate.of(1999, 10, 23))).isEqualTo("전갈");
        assertThat(service.starSignOf(LocalDate.of(1999, 12, 21))).isEqualTo("사수");
        assertThat(service.starSignOf(LocalDate.of(1999, 12, 22))).isEqualTo("염소");
        assertThat(service.starEmojiOf(LocalDate.of(1999, 10, 23))).isEqualTo("🦂");
        assertThat(service.starEmojiOf(LocalDate.of(1998, 6, 15))).isEqualTo("👯");
        assertThat(service.profile(LocalDate.of(1998, 6, 15)).starText()).isEqualTo("👯 쌍둥이");
    }

    @Test
    void animalFitCoversSameSamhapYukhapAndClash() {
        assertThat(service.fit(ZodiacAnimal.RAT, ZodiacAnimal.RAT)).isEqualTo(AnimalFit.SAME);
        assertThat(service.fit(ZodiacAnimal.RAT, ZodiacAnimal.DRAGON)).isEqualTo(AnimalFit.SAMHAP);
        assertThat(service.fit(ZodiacAnimal.RAT, ZodiacAnimal.OX)).isEqualTo(AnimalFit.YUKHAP);
        assertThat(service.fit(ZodiacAnimal.RAT, ZodiacAnimal.HORSE)).isEqualTo(AnimalFit.CLASH);
        assertThat(service.fit(ZodiacAnimal.TIGER, ZodiacAnimal.RABBIT)).isEqualTo(AnimalFit.NEUTRAL);
    }

    @Test
    void starFitUsesElementPairs() {
        assertThat(service.starFit("전갈", "전갈")).isEqualTo(StarFit.SAME);
        assertThat(service.starFit("전갈", "물고기")).isEqualTo(StarFit.HARMONY);
        assertThat(service.starFit("전갈", "사자")).isEqualTo(StarFit.CLASH);
        assertThat(service.starFit("쌍둥이", "사자")).isEqualTo(StarFit.HARMONY);
        assertThat(service.starFit("쌍둥이", "황소")).isEqualTo(StarFit.CLASH);
        assertThat(service.starFit("양", "황소")).isEqualTo(StarFit.NEUTRAL);
    }

    @Test
    void explainsMatchInPlainKorean() {
        var tiger = service.profile(LocalDate.of(1998, 6, 15));
        var rabbit = service.profile(LocalDate.of(1999, 10, 23));
        assertThat(service.animalExplain(tiger, rabbit)).contains("띠예요");
        assertThat(service.starExplain(tiger, rabbit)).contains("별자리예요");
        assertThat(service.animalExplain(tiger, tiger)).isEqualTo("둘 다 호랑이띠라 잘 맞아요");
        var dragon = service.profile(LocalDate.of(2000, 6, 1));
        var rooster = service.profile(LocalDate.of(2005, 6, 1));
        assertThat(service.animalExplain(dragon, rooster)).isEqualTo("용이랑 닭은 잘 맞는 띠예요");
        assertThat(service.animalExplain(rooster, tiger)).startsWith("닭이랑 호랑이는 ");
    }

    @Test
    void josaFollowsLastSyllable() {
        assertThat(Josa.of("민준", "이랑", "랑")).isEqualTo("민준이랑");
        assertThat(Josa.of("지아", "이랑", "랑")).isEqualTo("지아랑");
        assertThat(Josa.of("N", "이", "가")).isEqualTo("N이");
        assertThat(Josa.of("F", "이", "가")).isEqualTo("F가");
    }

    private String one(String name, LocalDate hostBirth, LocalDate guestBirth, RelationLabel label) {
        return service.rankComments(hostBirth, List.of(new BirthFlavorService.CommentTarget(name, guestBirth, label))).get(0);
    }

    private List<BirthFlavorService.CommentTarget> targets(RelationLabel label, int count) {
        List<BirthFlavorService.CommentTarget> list = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            list.add(new BirthFlavorService.CommentTarget("친구" + i, LocalDate.of(1995, 1, 1).plusDays(i), label));
        }
        return list;
    }

    @Test
    void punchLineStaysStableForSamePair() {
        LocalDate hostBirth = LocalDate.of(1998, 6, 15);
        LocalDate guestBirth = LocalDate.of(1999, 10, 23);
        String first = one("민지", hostBirth, guestBirth, RelationLabel.TRUE_MATE);
        String again = one("민지", hostBirth, guestBirth, RelationLabel.TRUE_MATE);
        assertThat(first).isEqualTo(again);
        assertThat(FlavorCopy.TRUE).contains(first);
    }

    @Test
    void sameLabelFriendsInOneMapNeverRepeatUntilPoolRunsOut() {
        LocalDate hostBirth = LocalDate.of(1998, 6, 15);
        for (RelationLabel label : RelationLabel.values()) {
            int size = FlavorCopy.lines(label).length;
            List<String> lines = service.rankComments(hostBirth, targets(label, size));
            assertThat(new HashSet<>(lines)).as(label.name()).hasSize(size);
            List<String> more = service.rankComments(hostBirth, targets(label, size + 3));
            assertThat(new HashSet<>(more)).hasSize(size);
        }
    }

    @Test
    void laterFriendDoesNotChangeEarlierComments() {
        LocalDate hostBirth = LocalDate.of(1998, 6, 15);
        List<String> before = service.rankComments(hostBirth, targets(RelationLabel.BIZ_MATE, 6));
        List<String> after = service.rankComments(hostBirth, targets(RelationLabel.BIZ_MATE, 7));
        assertThat(after.subList(0, 6)).isEqualTo(before);
        assertThat(service.rankComments(hostBirth, targets(RelationLabel.BIZ_MATE, 6))).isEqualTo(before);
    }

    @Test
    void punchLinesVaryAcrossNamesInSameBucket() {
        LocalDate hostBirth = LocalDate.of(1998, 6, 15);
        LocalDate guestBirth = LocalDate.of(1999, 10, 23);
        String[] names = {
                "민지", "하은", "예린", "서준", "도윤", "나연",
                "지아", "시우", "현우", "지민", "수아", "태민",
                "가은", "준호", "수빈", "하준", "서연", "지호",
                "유진", "민준", "채원", "건우", "소율", "시현"
        };
        var lines = Arrays.stream(names)
                .map(name -> one(name, hostBirth, guestBirth, RelationLabel.BIZ_MATE))
                .collect(Collectors.toSet());
        assertThat(lines).hasSizeGreaterThan(8);
    }

    @Test
    void eachLabelHasItsOwnPool() {
        Set<String> seen = new HashSet<>();
        for (RelationLabel label : RelationLabel.values()) {
            String[] pool = FlavorCopy.lines(label);
            assertThat(pool.length).as(label.name()).isBetween(20, 25);
            for (String line : pool) {
                assertThat(seen.add(line)).as("다른 등급과 겹침: " + line).isTrue();
                assertThat(line).doesNotEndWith("사이");
                int lastSpace = line.lastIndexOf(' ');
                assertThat(line.substring(0, lastSpace).length()).as(line).isLessThanOrEqualTo(25);
            }
        }
        assertThat(Arrays.stream(FlavorCopy.AWKWARD).noneMatch(line -> line.contains("부랄"))).isTrue();
        assertThat(Arrays.stream(FlavorCopy.DANGER).noneMatch(line -> line.contains("부랄"))).isTrue();
        assertThat(FlavorCopy.BURAL).contains("사고 치면 말리기 전에 카메라부터 켬 🎥");
        assertThat(FlavorCopy.DANGER).contains("이러다 제일 친해질 수도 있음 🔁");
    }

    @Test
    void commentFollowsLabelNotChemistry() {
        LocalDate birth = LocalDate.of(1998, 6, 15);
        String awkward = one("현우", birth, birth, RelationLabel.AWKWARD_MATE);
        String danger = one("현우", birth, birth, RelationLabel.DANGER_MATE);
        assertThat(FlavorCopy.AWKWARD).contains(awkward);
        assertThat(FlavorCopy.DANGER).contains(danger);
        assertThat(FlavorCopy.BURAL).doesNotContain(awkward, danger);
    }

    @Test
    void rejectsFutureBirthDate() {
        assertThatThrownBy(() -> service.requireBirthDate(LocalDate.now().plusDays(1)))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
