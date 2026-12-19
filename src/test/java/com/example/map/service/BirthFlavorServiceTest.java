package com.example.map.service;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;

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
    }

    @Test
    void punchLineStaysStableForSamePair() {
        var host = service.profile(LocalDate.of(1998, 6, 15));
        var guest = service.profile(LocalDate.of(1999, 10, 23));
        LocalDate hostBirth = LocalDate.of(1998, 6, 15);
        LocalDate guestBirth = LocalDate.of(1999, 10, 23);
        String first = service.rankComment(host, guest, "민지", hostBirth, guestBirth, RelationLabel.TRUE_MATE);
        String again = service.rankComment(host, guest, "민지", hostBirth, guestBirth, RelationLabel.TRUE_MATE);
        assertThat(first).isEqualTo(again);
        assertThat(FlavorCopy.TRUE).contains(first);
    }

    @Test
    void punchLinesVaryAcrossNamesInSameBucket() {
        var host = service.profile(LocalDate.of(1998, 6, 15));
        LocalDate hostBirth = LocalDate.of(1998, 6, 15);
        LocalDate guestBirth = LocalDate.of(1999, 10, 23);
        var guest = service.profile(guestBirth);
        String[] names = {
                "민지", "하은", "예린", "서준", "도윤", "나연",
                "지아", "시우", "현우", "지민", "수아", "태민",
                "가은", "준호", "수빈", "하준", "서연", "지호",
                "유진", "민준", "채원", "건우", "소율", "시현"
        };
        var lines = java.util.Arrays.stream(names)
                .map(name -> service.rankComment(host, guest, name, hostBirth, guestBirth, RelationLabel.BIZ_MATE))
                .collect(java.util.stream.Collectors.toSet());
        assertThat(lines).hasSizeGreaterThan(8);
    }

    @Test
    void eachLabelHasItsOwnPool() {
        java.util.Set<String> seen = new java.util.HashSet<>();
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
        assertThat(java.util.Arrays.stream(FlavorCopy.AWKWARD).noneMatch(line -> line.contains("부랄"))).isTrue();
        assertThat(java.util.Arrays.stream(FlavorCopy.DANGER).noneMatch(line -> line.contains("부랄"))).isTrue();
        assertThat(FlavorCopy.BURAL).contains("사고 치면 말리기 전에 카메라부터 켬 🎥");
        assertThat(FlavorCopy.DANGER).contains("이러다 제일 친해질 수도 있음 🔁");
    }

    @Test
    void commentFollowsLabelNotChemistry() {
        var twin = service.profile(LocalDate.of(1998, 6, 15));
        LocalDate birth = LocalDate.of(1998, 6, 15);
        String awkward = service.rankComment(twin, twin, "현우", birth, birth, RelationLabel.AWKWARD_MATE);
        String danger = service.rankComment(twin, twin, "현우", birth, birth, RelationLabel.DANGER_MATE);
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
