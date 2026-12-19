package com.example.map.service;

import com.example.map.entity.CoupleMap;
import com.example.map.repository.CoupleMapPersonRepository;
import com.example.map.repository.CoupleMapRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

// 계정당 지도 1개를 지키면서 "이 지도로 바꾸기" 가 남의 지도를 못 가로채는지
class CoupleMapServiceAccountTest {

    private final CoupleMapRepository maps = mock(CoupleMapRepository.class);
    private final CoupleMapPersonRepository people = mock(CoupleMapPersonRepository.class);
    private CoupleMapService service;

    private CoupleMap saved;
    private CoupleMap fresh;

    @BeforeEach
    void setUp() {
        service = new CoupleMapService(
                maps,
                people,
                new NameCompatibilityService(),
                new BirthFlavorService(),
                new MbtiCompatibilityService(),
                new RegionCatalog(new ObjectMapper())
        );
        saved = map("old", "t-old", "kakao-1");
        fresh = map("new", "t-new", null);
        when(maps.findById("old")).thenReturn(Optional.of(saved));
        when(maps.findById("new")).thenReturn(Optional.of(fresh));
        when(maps.findByUserIdOrderByUpdatedAtDesc("kakao-1")).thenReturn(List.of(saved));
        when(people.findByMap_IdOrderByScoreDescCreatedAtAsc(anyString())).thenReturn(List.of());
    }

    @Test
    void movesAccountToThisMapAndDetachesOldOne() {
        var view = service.moveAccountTo("kakao-1", "new", "t-new");

        assertThat(fresh.getUserId()).isEqualTo("kakao-1");
        assertThat(saved.getUserId()).isNull();
        assertThat(view.host()).isTrue();
        assertThat(view.claimed()).isTrue();
    }

    @Test
    void wrongTokenCannotMove() {
        assertThatThrownBy(() -> service.moveAccountTo("kakao-1", "new", "t-old"))
                .isInstanceOf(ResponseStatusException.class);
        assertThat(saved.getUserId()).isEqualTo("kakao-1");
        assertThat(fresh.getUserId()).isNull();
    }

    @Test
    void cannotTakeMapSavedToAnotherAccount() {
        assertThatThrownBy(() -> service.moveAccountTo("kakao-2", "old", "t-old"))
                .isInstanceOf(ResponseStatusException.class);
        assertThat(saved.getUserId()).isEqualTo("kakao-1");
    }

    @Test
    void needsLogin() {
        assertThatThrownBy(() -> service.moveAccountTo("", "new", "t-new"))
                .isInstanceOf(ResponseStatusException.class);
    }

    @Test
    void claimStillKeepsOneMapPerAccount() {
        when(maps.findByIdAndHostToken("new", "t-new")).thenReturn(Optional.of(fresh));

        int claimed = service.claim("kakao-1", List.of(new com.example.map.dto.ClaimMapItem("new", "t-new")));

        assertThat(claimed).isZero();
        assertThat(fresh.getUserId()).isNull();
    }

    private static CoupleMap map(String id, String token, String userId) {
        CoupleMap map = new CoupleMap();
        map.setId(id);
        map.setHostName("민준");
        map.setHostSigunguCode("11440");
        map.setHostBirthDate(LocalDate.of(1999, 3, 14));
        map.setHostToken(token);
        map.setUserId(userId);
        map.setCreatedAt(LocalDateTime.now());
        map.setUpdatedAt(LocalDateTime.now());
        return map;
    }
}
