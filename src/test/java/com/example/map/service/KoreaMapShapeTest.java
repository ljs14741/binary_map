package com.example.map.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class KoreaMapShapeTest {

    @Test
    void readsAllSigunguFromSvg() {
        KoreaMapShape map = KoreaMapShape.get();
        assertThat(map.lands()).hasSizeGreaterThan(240);
        KoreaMapShape.Land gangnam = map.find("11680");
        assertThat(gangnam).isNotNull();
        assertThat(gangnam.sidoCode()).isEqualTo("11");
        assertThat(gangnam.shape().contains(gangnam.center())).isTrue();
    }

    @Test
    void findsMergedOldCodeThroughAlias() {
        KoreaMapShape map = KoreaMapShape.get();
        assertThat(map.find("41194")).isNotNull();
        assertThat(map.find("99999")).isNull();
        assertThat(map.find("")).isNull();
    }
}
