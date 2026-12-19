package com.example.map.service;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MbtiCompatibilityServiceTest {

    private final MbtiCompatibilityService service = new MbtiCompatibilityService();

    @Test
    void blankIsSkipped() {
        assertThat(service.normalize("")).isNull();
        assertThat(service.normalize("몰라요")).isNull();
        assertThat(service.calculate("ENFP", "")).isNull();
    }

    @Test
    void rejectsBrokenType() {
        assertThatThrownBy(() -> service.normalize("ABCD"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void sameTypeScoresHundred() {
        var result = service.calculate("enfp", "ENFP");
        assertThat(result.score()).isEqualTo(100);
        assertThat(result.label()).isEqualTo("코드일치");
        assertThat(result.line()).isEqualTo("네 글자 다 같음. 거울 보는 사이 🪞");
    }

    @Test
    void oppositeTypeIsLowButNotZero() {
        var result = service.calculate("ENFP", "ISTJ");
        assertThat(result.score()).isEqualTo(8 + 5 + 6 + 7);
        assertThat(result.label()).isEqualTo("다른행성");
        assertThat(result.line()).isNotBlank();
    }

    @Test
    void snMismatchWeighsMoreThanEi() {
        var sn = service.calculate("ENFP", "ESFP");
        var ei = service.calculate("ENFP", "INFP");
        assertThat(sn.score()).isLessThan(ei.score());
    }

    @Test
    void headlinePrefersLopsidedAxis() {
        String line = service.headline("INTJ", List.of("ENFP", "ISFP", "ESFJ", "INFP"));
        assertThat(line).contains("F");
    }

    @Test
    void headlineNeedsTwoPeople() {
        assertThat(service.headline("ENFP", List.of())).isNull();
    }

    @Test
    void sameAxisLinesDifferForEachLetter() {
        assertThat(service.calculate("ENFP", "ENFP").axes().get(0)).isEqualTo("둘 다 일단 나가자 파 🎉");
        assertThat(service.calculate("INFP", "INFP").axes().get(0)).isEqualTo("둘 다 집이 최고 파 🏠");
        assertThat(service.calculate("ENFP", "ESFP").line()).isEqualTo("'만약에' 질문에 한 명만 진지함 🧟");
    }

    @Test
    void headlineUsesRightParticleForN() {
        assertThat(service.headline(null, List.of("INFP", "ENFJ", "INTP"))).isEqualTo("N만 3명, S는 아직 0명");
        assertThat(service.headline(null, List.of("ENFP", "ENTJ", "ESFJ", "ENFJ", "ISTJ", "ESFP", "ISTP"))).startsWith("E가 5명, ");
    }
}
