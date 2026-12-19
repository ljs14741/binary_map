package com.example.map.controller;

import com.example.map.config.KakaoAuth;
import com.example.map.config.HostTokenSupport;
import com.example.map.dto.MapConquest;
import com.example.map.dto.SampleFriend;
import com.example.map.dto.SampleLabelCount;
import com.example.map.service.MapGrade;
import com.example.map.service.RelationLabel;
import com.example.map.service.Sido;
import com.example.map.service.BirthFlavorService;
import com.example.map.service.CoupleMapService;
import com.example.map.service.MbtiCompatibilityService;
import com.example.map.service.NameCompatibilityService;
import com.example.map.service.RegionCatalog;
import com.example.map.service.ShareImageService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Controller
@RequiredArgsConstructor
public class MapController {

    private static final LocalDate SAMPLE_HOST_BIRTH = LocalDate.of(1998, 6, 15);

    private final ObjectMapper objectMapper;
    private final CoupleMapService coupleMapService;
    private final BirthFlavorService birthFlavorService;
    private final NameCompatibilityService nameCompatibilityService;
    private final MbtiCompatibilityService mbtiCompatibilityService;
    private final RegionCatalog regionCatalog;
    private final ShareImageService shareImageService;

    @GetMapping("/")
    public String home(Model model) throws JsonProcessingException {
        List<SampleFriend> friends = sampleFriends();
        var host = birthFlavorService.profile(SAMPLE_HOST_BIRTH);
        var sampleFold = nameCompatibilityService.calculate("수현", "민지");
        model.addAttribute("sampleFriends", friends);
        model.addAttribute("sampleFriendsJson", objectMapper.writeValueAsString(friends));
        model.addAttribute("sampleCounts", sampleCounts(friends));
        model.addAttribute("sampleTotal", friends.size());
        model.addAttribute("sampleHostSign", host.animalEmoji() + " " + host.animalName() + " · " + host.starText());
        model.addAttribute("sampleConquest", sampleConquest(friends));
        model.addAttribute("sampleMbtiHeadline", mbtiCompatibilityService.headline(
                "ENFP",
                friends.stream().map(SampleFriend::mbti).toList()
        ));
        model.addAttribute("sampleFoldJson", objectMapper.writeValueAsString(Map.of(
                "letters", sampleFold.letters(),
                "stages", sampleFold.stages(),
                "caption", "수현 → 민지"
        )));
        addRegionAttrs(model);
        return "main";
    }

    @GetMapping("/m/{id}")
    public String room(
            @PathVariable String id,
            HttpServletRequest request,
            Authentication authentication,
            Model model
    ) throws JsonProcessingException {
        var view = coupleMapService.view(id, HostTokenSupport.read(request, id), KakaoAuth.userId(authentication));
        model.addAttribute("mapView", view);
        model.addAttribute("mapJson", objectMapper.writeValueAsString(view));
        model.addAttribute("maxPeople", CoupleMapService.MAX_PEOPLE);
        addRegionAttrs(model);
        return "room";
    }

    @GetMapping(value = "/m/{id}/og.png", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> shareImage(@PathVariable String id) {
        var view = coupleMapService.view(id, null, null);
        byte[] png = shareImageService.render(view);
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .cacheControl(CacheControl.maxAge(2, TimeUnit.MINUTES).cachePublic())
                .eTag(view.total() + "-" + view.conquestPercent())
                .body(png);
    }

    @GetMapping("/privacy-policy")
    public String privacy() {
        return "privacy-policy";
    }

    @GetMapping("/about")
    public String about() {
        return "redirect:https://binaryworld.kr/about";
    }

    @GetMapping("/contact")
    public String contact() {
        return "redirect:https://binaryworld.kr/contact";
    }

    private void addRegionAttrs(Model model) throws JsonProcessingException {
        model.addAttribute("sidos", Sido.all());
        model.addAttribute("sigungusJson", objectMapper.writeValueAsString(regionCatalog.all()));
    }

    private List<SampleFriend> sampleFriends() {
        List<SampleFriend> friends = List.of(
                friend("민지", "서울 강남구", "11", "11680", 97, 97, RelationLabel.BURAL_MATE, RelationLabel.BURAL_MATE, LocalDate.of(1999, 10, 23), "ENFP"),
                friend("하은", "제주 제주시", "50", "50110", 88, 91, RelationLabel.BURAL_MATE, RelationLabel.BURAL_MATE, LocalDate.of(2000, 8, 5), "INFP"),
                friend("예린", "광주 북구", "29", "29170", 91, 72, RelationLabel.BURAL_MATE, RelationLabel.TRUE_MATE, LocalDate.of(1998, 7, 1), "ESFJ"),
                friend("서준", "부산 해운대구", "26", "26350", 82, 70, RelationLabel.TRUE_MATE, RelationLabel.TRUE_MATE, LocalDate.of(1996, 1, 10), "ENFJ"),
                friend("도윤", "경기 성남 분당구", "41", "41135", 74, 80, RelationLabel.TRUE_MATE, RelationLabel.TRUE_MATE, LocalDate.of(1990, 5, 1), "ISFP"),
                friend("나연", "충북 청주 흥덕구", "43", "43113", 78, 55, RelationLabel.TRUE_MATE, RelationLabel.BIZ_MATE, LocalDate.of(1997, 9, 25), "ESFP"),
                friend("지아", "인천 연수구", "28", "28185", 61, 58, RelationLabel.BIZ_MATE, RelationLabel.BIZ_MATE, LocalDate.of(1989, 3, 21), "INFJ"),
                friend("시우", "대전 유성구", "30", "30200", 58, 42, RelationLabel.BIZ_MATE, RelationLabel.AWKWARD_MATE, LocalDate.of(1992, 11, 22), "ISFJ"),
                friend("현우", "대구 수성구", "27", "27260", 41, 35, RelationLabel.AWKWARD_MATE, RelationLabel.AWKWARD_MATE, LocalDate.of(1994, 12, 25), "ESFJ"),
                friend("지민", "대구 달서구", "27", "27290", 38, 48, RelationLabel.AWKWARD_MATE, RelationLabel.AWKWARD_MATE, LocalDate.of(1993, 4, 20), "INFP"),
                friend("수아", "강원 춘천시", "42", "42110", 35, 22, RelationLabel.AWKWARD_MATE, RelationLabel.DANGER_MATE, LocalDate.of(1991, 2, 19), "ENFP"),
                friend("태민", "울산 남구", "31", "31140", 18, 7, RelationLabel.DANGER_MATE, RelationLabel.DANGER_MATE, LocalDate.of(1995, 6, 22), "ESTP")
        );
        List<String> comments = birthFlavorService.rankComments(
                SAMPLE_HOST_BIRTH,
                friends.stream()
                        .map(friend -> new BirthFlavorService.CommentTarget(
                                friend.name(),
                                LocalDate.parse(friend.birthDate()),
                                RelationLabel.shown(friend.score(), friend.reverseScore())))
                        .toList());
        List<SampleFriend> withComments = new ArrayList<>();
        for (int index = 0; index < friends.size(); index++) {
            withComments.add(friends.get(index).withComment(comments.get(index)));
        }
        return withComments.stream()
                .sorted(this::compareRank)
                .toList();
    }

    private SampleFriend friend(
            String name,
            String sido,
            String sidoCode,
            String sigunguCode,
            int score,
            int reverseScore,
            RelationLabel label,
            RelationLabel reverse,
            LocalDate birth,
            String mbti
    ) {
        var guest = birthFlavorService.profile(birth);
        var mbtiFit = mbtiCompatibilityService.calculate("ENFP", mbti);
        return new SampleFriend(
                name,
                sido,
                sidoCode,
                sigunguCode,
                score,
                label.displayName(),
                label.mapColor(),
                reverseScore,
                reverse.displayName(),
                reverse.mapColor(),
                guest.animalName(),
                guest.animalEmoji(),
                guest.starSign(),
                guest.starEmoji(),
                birth.toString(),
                null,
                mbti,
                mbtiFit == null ? null : mbtiFit.score(),
                mbtiFit == null ? null : mbtiFit.label(),
                mbtiFit == null ? null : mbtiFit.color()
        );
    }

    private MapConquest sampleConquest(List<SampleFriend> friends) {
        Set<String> sidos = new LinkedHashSet<>();
        sidos.add("11");
        friends.forEach(friend -> sidos.add(friend.sidoCode()));
        int filled = sidos.size();
        int total = Sido.all().size();
        MapGrade grade = MapGrade.fromSidoCount(filled);
        List<String> empty = Sido.all().stream()
                .filter(sido -> !sidos.contains(sido.code()))
                .map(Sido::label)
                .toList();
        String nudge = empty.size() <= 3
                ? String.join("·", empty) + "만 비었어요."
                : String.join("·", empty.subList(0, 3)) + " 등 " + empty.size() + "곳이 비었어요.";
        return new MapConquest(
                filled,
                total,
                Math.round(filled * 100f / total),
                filled,
                grade.displayName(),
                grade.emoji(),
                grade.note(),
                empty,
                nudge,
                8
        );
    }

    private List<SampleLabelCount> sampleCounts(List<SampleFriend> friends) {
        Map<String, Long> grouped = friends.stream()
                .collect(Collectors.groupingBy(this::rankLabel, Collectors.counting()));
        List<SampleLabelCount> counts = new ArrayList<>();
        for (RelationLabel label : RelationLabel.values()) {
            counts.add(new SampleLabelCount(
                    label.titledName(),
                    label.mapColor(),
                    grouped.getOrDefault(label.displayName(), 0L).intValue(),
                    label.displayName()
            ));
        }
        return counts;
    }

    private String rankLabel(SampleFriend friend) {
        return RelationLabel.shown(friend.score(), friend.reverseScore()).displayName();
    }

    private int compareRank(SampleFriend a, SampleFriend b) {
        int high = Integer.compare(
                Math.max(b.score(), b.reverseScore()),
                Math.max(a.score(), a.reverseScore()));
        if (high != 0) {
            return high;
        }
        int low = Integer.compare(
                Math.min(b.score(), b.reverseScore()),
                Math.min(a.score(), a.reverseScore()));
        if (low != 0) {
            return low;
        }
        return a.name().compareTo(b.name());
    }
}
