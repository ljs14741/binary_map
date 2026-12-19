package com.example.map.service;

import com.example.map.dto.AnimalCount;
import com.example.map.dto.ClaimMapItem;
import com.example.map.dto.CreatedMapResponse;
import com.example.map.dto.JoinMapResponse;
import com.example.map.dto.MapConquest;
import com.example.map.dto.MapPersonView;
import com.example.map.dto.MapSummary;
import com.example.map.dto.MapView;
import com.example.map.dto.SampleLabelCount;
import com.example.map.entity.CoupleMap;
import com.example.map.entity.CoupleMapPerson;
import com.example.map.repository.CoupleMapPersonRepository;
import com.example.map.repository.CoupleMapRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CoupleMapService {

    public static final int MAX_PEOPLE = 60;
    private static final String SHARE_BASE = "https://map.binaryworld.kr/m/";
    private static final int MIN_PEOPLE_FOR_PERCENT = 3;
    private static final int MIN_MAPS_FOR_PERCENT = 20;

    private final CoupleMapRepository coupleMapRepository;
    private final CoupleMapPersonRepository coupleMapPersonRepository;
    private final NameCompatibilityService nameCompatibilityService;
    private final BirthFlavorService birthFlavorService;
    private final MbtiCompatibilityService mbtiCompatibilityService;
    private final RegionCatalog regionCatalog;

    @Transactional
    public CreatedMapResponse create(
            String hostName,
            String hostSigunguCode,
            LocalDate hostBirthDate,
            String hostMbti,
            String userId
    ) {
        boolean loggedIn = userId != null && !userId.isBlank();
        if (loggedIn) {
            var existing = coupleMapRepository.findFirstByUserIdOrderByCreatedAtAsc(userId);
            if (existing.isPresent()) {
                return toCreated(existing.get());
            }
        }
        String name = requireName(hostName);
        Sigungu sigungu = regionCatalog.fromCode(hostSigunguCode);
        LocalDate birth = birthFlavorService.requireBirthDate(hostBirthDate);
        LocalDateTime now = LocalDateTime.now();

        CoupleMap map = new CoupleMap();
        map.setId(UUID.randomUUID().toString());
        map.setHostName(name);
        map.setHostSigunguCode(sigungu.code());
        map.setHostBirthDate(birth);
        map.setHostMbti(mbtiCompatibilityService.normalize(hostMbti));
        map.setHostToken(UUID.randomUUID().toString());
        map.setUserId(loggedIn ? userId : null);
        map.setCreatedAt(now);
        map.setUpdatedAt(now);
        coupleMapRepository.save(map);

        return toCreated(map);
    }

    @Transactional(readOnly = true)
    public MapView view(String mapId, String hostToken, String userId) {
        CoupleMap map = getMap(mapId);
        return toView(map, isHost(map, hostToken, userId));
    }

    @Transactional(readOnly = true)
    public List<MapSummary> listByUser(String userId) {
        if (userId == null || userId.isBlank()) {
            return List.of();
        }
        return coupleMapRepository.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional
    public JoinMapResponse join(String mapId, String guestName, String sigunguCode, LocalDate birthDate, String mbti) {
        CoupleMap map = getMap(mapId);
        String name = requireName(guestName);
        Sigungu sigungu = regionCatalog.fromCode(sigunguCode);
        LocalDate birth = birthFlavorService.requireBirthDate(birthDate);
        if (name.equals(map.getHostName())) {
            throw new IllegalArgumentException("지도 닉네임과 같은 이름은 쓸 수 없어요. 다른 닉네임을 적어 주세요.");
        }
        if (coupleMapPersonRepository.findByMap_IdAndPersonName(mapId, name).isPresent()) {
            throw new IllegalArgumentException("이미 그 닉네임으로 들어온 친구가 있어요. 다른 닉네임을 써 주세요.");
        }
        if (coupleMapPersonRepository.countByMap_Id(mapId) >= MAX_PEOPLE) {
            throw new IllegalArgumentException("이 지도는 친구가 가득 찼어요.");
        }

        LocalDateTime now = LocalDateTime.now();
        CoupleMapPerson person = new CoupleMapPerson();
        person.setMap(map);
        person.setPersonName(name);
        person.setSigunguCode(sigungu.code());
        person.setBirthDate(birth);
        person.setMbti(mbtiCompatibilityService.normalize(mbti));
        person.setCreatedAt(now);
        person.setUpdatedAt(now);
        applyScores(map, person);
        coupleMapPersonRepository.save(person);
        return toJoinResponse(map, person);
    }

    @Transactional
    public JoinMapResponse updateGuest(
            String mapId,
            String previousName,
            String guestName,
            String sigunguCode,
            LocalDate birthDate,
            String mbti
    ) {
        CoupleMap map = getMap(mapId);
        String oldName = requireName(previousName);
        CoupleMapPerson person = coupleMapPersonRepository.findByMap_IdAndPersonName(mapId, oldName)
                .orElseThrow(() -> new IllegalArgumentException("이 지도에서 내 기록을 찾을 수 없어요. 다시 들어와 주세요."));
        String name = requireName(guestName);
        Sigungu sigungu = regionCatalog.fromCode(sigunguCode);
        LocalDate birth = birthFlavorService.requireBirthDate(birthDate);
        if (name.equals(map.getHostName())) {
            throw new IllegalArgumentException("지도 닉네임과 같은 이름은 쓸 수 없어요. 다른 닉네임을 적어 주세요.");
        }
        boolean nameChanged = !name.equals(person.getPersonName());
        if (nameChanged && coupleMapPersonRepository.findByMap_IdAndPersonName(mapId, name).isPresent()) {
            throw new IllegalArgumentException("이미 그 닉네임으로 들어온 친구가 있어요. 다른 닉네임을 써 주세요.");
        }
        person.setPersonName(name);
        person.setSigunguCode(sigungu.code());
        person.setBirthDate(birth);
        person.setMbti(mbtiCompatibilityService.normalize(mbti));
        person.setUpdatedAt(LocalDateTime.now());
        if (nameChanged) {
            applyScores(map, person);
        }
        return toJoinResponse(map, person);
    }

    @Transactional
    public MapView updateHost(
            String mapId,
            String hostToken,
            String userId,
            String hostName,
            String hostSigunguCode,
            LocalDate hostBirthDate,
            String hostMbti
    ) {
        CoupleMap map = requireHost(mapId, hostToken, userId);
        String name = requireName(hostName);
        Sigungu sigungu = regionCatalog.fromCode(hostSigunguCode);
        LocalDate birth = birthFlavorService.requireBirthDate(hostBirthDate);
        boolean nameChanged = !name.equals(map.getHostName());
        if (nameChanged && coupleMapPersonRepository.findByMap_IdAndPersonName(mapId, name).isPresent()) {
            throw new IllegalArgumentException("이미 그 이름으로 들어온 친구가 있어요. 다른 이름을 써 주세요.");
        }
        map.setHostName(name);
        map.setHostSigunguCode(sigungu.code());
        map.setHostBirthDate(birth);
        map.setHostMbti(mbtiCompatibilityService.normalize(hostMbti));
        map.setUpdatedAt(LocalDateTime.now());
        if (nameChanged) {
            recalculate(map);
        }
        return toView(map, true);
    }

    @Transactional
    public int claim(String userId, List<ClaimMapItem> items) {
        if (userId == null || userId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "카카오 로그인이 필요해요.");
        }
        if (items == null || items.isEmpty()) {
            return 0;
        }
        int claimed = 0;
        LocalDateTime now = LocalDateTime.now();
        for (ClaimMapItem item : items) {
            if (item == null || item.id() == null || item.token() == null) {
                continue;
            }
            var map = coupleMapRepository.findByIdAndHostToken(item.id(), item.token());
            if (map.isEmpty()) {
                continue;
            }
            CoupleMap found = map.get();
            if (found.getUserId() != null && !found.getUserId().equals(userId)) {
                continue;
            }
            if (userId.equals(found.getUserId())) {
                continue;
            }
            if (!coupleMapRepository.findByUserIdOrderByUpdatedAtDesc(userId).isEmpty()) {
                continue;
            }
            found.setUserId(userId);
            found.setUpdatedAt(now);
            claimed += 1;
        }
        return claimed;
    }

    /**
     * 이 지도를 내 카카오 계정의 지도로 바꿈. 계정당 지도 1개라 원래 붙어 있던 지도는 계정에서 뗌.
     * 뗀 지도는 지워지지 않고, 그 지도를 만든 브라우저(방장 토큰)에서만 관리할 수 있게 됨.
     * 남의 계정 지도를 가로채지 않게 방장 토큰이 맞아야만 바꿈.
     */
    @Transactional
    public MapView moveAccountTo(String userId, String mapId, String hostToken) {
        if (userId == null || userId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "카카오 로그인이 필요해요.");
        }
        CoupleMap map = getMap(mapId);
        if (hostToken == null || hostToken.isBlank() || !hostToken.equals(map.getHostToken())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "이 지도를 만든 브라우저에서만 바꿀 수 있어요.");
        }
        if (map.getUserId() != null && !map.getUserId().isBlank() && !userId.equals(map.getUserId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "다른 카카오 계정에 저장된 지도예요.");
        }
        LocalDateTime now = LocalDateTime.now();
        for (CoupleMap other : coupleMapRepository.findByUserIdOrderByUpdatedAtDesc(userId)) {
            if (!other.getId().equals(map.getId())) {
                other.setUserId(null);
                other.setUpdatedAt(now);
            }
        }
        map.setUserId(userId);
        map.setUpdatedAt(now);
        return toView(map, true);
    }

    @Transactional
    public void deleteMap(String mapId, String hostToken, String userId) {
        CoupleMap map = requireHost(mapId, hostToken, userId);
        List<CoupleMapPerson> people = coupleMapPersonRepository.findByMap_IdOrderByScoreDescCreatedAtAsc(mapId);
        coupleMapPersonRepository.deleteAll(people);
        coupleMapRepository.delete(map);
    }

    @Transactional
    public MapView deletePerson(String mapId, String hostToken, String userId, Long personId) {
        CoupleMap map = requireHost(mapId, hostToken, userId);
        CoupleMapPerson person = coupleMapPersonRepository.findByIdAndMap_Id(personId, mapId)
                .orElseThrow(() -> new IllegalArgumentException("친구를 찾을 수 없어요."));
        coupleMapPersonRepository.delete(person);
        return toView(map, true);
    }

    private void recalculate(CoupleMap map) {
        List<CoupleMapPerson> people = coupleMapPersonRepository.findByMap_IdOrderByScoreDescCreatedAtAsc(map.getId());
        LocalDateTime now = LocalDateTime.now();
        for (CoupleMapPerson person : people) {
            applyScores(map, person);
            person.setUpdatedAt(now);
        }
    }

    private void applyScores(CoupleMap map, CoupleMapPerson person) {
        var forward = nameCompatibilityService.calculate(map.getHostName(), person.getPersonName());
        var reverse = nameCompatibilityService.calculate(person.getPersonName(), map.getHostName());
        person.setScore(forward.score());
        person.setReverseScore(reverse.score());
        person.setLabel(forward.label().displayName());
    }

    private JoinMapResponse toJoinResponse(CoupleMap map, CoupleMapPerson person) {
        var forward = nameCompatibilityService.calculate(map.getHostName(), person.getPersonName());
        var reverse = nameCompatibilityService.calculate(person.getPersonName(), map.getHostName());
        RelationLabel label = forward.label();
        var hostProfile = birthFlavorService.profile(map.getHostBirthDate());
        var guestProfile = birthFlavorService.profile(person.getBirthDate());
        AnimalFit fit = hostProfile == null || guestProfile == null
                ? null
                : birthFlavorService.fit(hostProfile.animal(), guestProfile.animal());
        var starFit = hostProfile == null || guestProfile == null
                ? null
                : birthFlavorService.starFit(hostProfile.starSign(), guestProfile.starSign());
        var mbti = mbtiCompatibilityService.calculate(map.getHostMbti(), person.getMbti());
        MapView mapView = toView(map, false);
        int rankTotal = mapView.people().size();
        int myRank = rankOf(mapView.people(), person.getPersonName());
        return new JoinMapResponse(
                map.getHostName(),
                person.getPersonName(),
                forward.letters(),
                forward.stages(),
                forward.score(),
                label.titledName(),
                label.mapColor(),
                reverse.letters(),
                reverse.stages(),
                reverse.score(),
                reverse.label().titledName(),
                reverse.label().mapColor(),
                mapView,
                commentOf(mapView.people(), person.getId()),
                fit == null ? null : fit.simpleLabel(),
                starFit == null ? null : starFit.displayName(),
                birthFlavorService.animalExplain(hostProfile, guestProfile),
                birthFlavorService.starExplain(hostProfile, guestProfile),
                hostProfile == null ? null : hostProfile.animalName(),
                hostProfile == null ? null : hostProfile.animalEmoji(),
                guestProfile == null ? null : guestProfile.animalName(),
                guestProfile == null ? null : guestProfile.animalEmoji(),
                hostProfile == null ? null : hostProfile.starSign(),
                hostProfile == null ? null : hostProfile.starEmoji(),
                guestProfile == null ? null : guestProfile.starSign(),
                guestProfile == null ? null : guestProfile.starEmoji(),
                myRank,
                rankTotal,
                rankLine(myRank, rankTotal, map.getHostName()),
                mbti == null ? null : mbti.hostMbti(),
                mbti == null ? person.getMbti() : mbti.guestMbti(),
                mbti == null ? null : mbti.score(),
                mbti == null ? null : mbti.label(),
                mbti == null ? null : mbti.color(),
                mbti == null ? null : mbti.line()
        );
    }

    private int rankOf(List<MapPersonView> people, String name) {
        for (int index = 0; index < people.size(); index++) {
            if (people.get(index).name().equals(name)) {
                return index + 1;
            }
        }
        return people.size();
    }

    /** 게스트가 다시 들어올 이유를 만드는 한 줄. 1등은 왕좌, 나머지는 추격 대상을 알려 준다. */
    private String rankLine(int myRank, int total, String hostName) {
        if (total <= 1) {
            return hostName + "님의 첫 짝꿍이에요.";
        }
        if (myRank == 1) {
            return total + "명 중 1위. 지금 " + hostName + "님의 1등 짝꿍이에요.";
        }
        if (myRank == total) {
            return total + "명 중 " + myRank + "위. 다음 사람한테 희망을 걸어 봐요.";
        }
        return total + "명 중 " + myRank + "위. " + (myRank - 1) + "명만 넘으면 1등이에요.";
    }

    private CoupleMap requireHost(String mapId, String hostToken, String userId) {
        CoupleMap map = getMap(mapId);
        if (!isHost(map, hostToken, userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "이 지도를 관리할 수 없어요.");
        }
        return map;
    }

    private CoupleMap getMap(String mapId) {
        return coupleMapRepository.findById(mapId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "지도를 찾을 수 없어요."));
    }

    private boolean isHost(CoupleMap map, String hostToken, String userId) {
        if (hostToken != null && !hostToken.isBlank() && hostToken.equals(map.getHostToken())) {
            return true;
        }
        return userId != null && !userId.isBlank() && userId.equals(map.getUserId());
    }

    /** 채운 시도·시군구 수와 등급. 빈 지도는 0으로 둬서 채우고 싶게 만든다. */
    private MapConquest conquestOf(CoupleMap map, List<CoupleMapPerson> rows) {
        Set<String> sidoCodes = new LinkedHashSet<>();
        Set<String> sigunguCodes = new LinkedHashSet<>();
        Sigungu hostSigungu = regionCatalog.fromCode(map.getHostSigunguCode());
        sidoCodes.add(hostSigungu.sidoCode());
        sigunguCodes.add(hostSigungu.code());
        for (CoupleMapPerson person : rows) {
            Sigungu sigungu = regionCatalog.fromCode(person.getSigunguCode());
            sidoCodes.add(sigungu.sidoCode());
            sigunguCodes.add(sigungu.code());
        }
        List<String> emptySidos = Sido.all().stream()
                .filter(sido -> !sidoCodes.contains(sido.code()))
                .map(Sido::label)
                .toList();
        boolean alone = rows.isEmpty();
        int sidoTotal = Sido.all().size();
        int sidoFilled = alone ? 0 : sidoCodes.size();
        MapGrade grade = MapGrade.fromSidoCount(sidoFilled);
        return new MapConquest(
                sidoFilled,
                sidoTotal,
                Math.round(sidoFilled * 100f / sidoTotal),
                alone ? 0 : sigunguCodes.size(),
                grade.displayName(),
                grade.emoji(),
                grade.note(),
                emptySidos,
                inviteNudge(emptySidos, alone),
                topPercentOf(rows.size())
        );
    }

    private String inviteNudge(List<String> emptySidos, boolean alone) {
        if (alone) {
            return "아직 아무도 없어요. 링크를 보내면 친구 사는 곳에 첫 핀이 찍혀요.";
        }
        if (emptySidos.isEmpty()) {
            return "17개 시도를 다 칠했어요. 이제 시군구를 채워 보세요.";
        }
        if (emptySidos.size() <= 3) {
            return String.join("·", emptySidos) + "만 비었어요. 거기 사는 친구에게 링크를 보내세요.";
        }
        return String.join("·", emptySidos.subList(0, 3)) + " 등 " + emptySidos.size() + "곳이 비었어요.";
    }

    /** 비교 대상이 적으면 순위가 의미 없으니 숨긴다. */
    private Integer topPercentOf(int people) {
        if (people < MIN_PEOPLE_FOR_PERCENT) {
            return null;
        }
        long totalMaps = coupleMapRepository.count();
        if (totalMaps < MIN_MAPS_FOR_PERCENT) {
            return null;
        }
        long better = coupleMapPersonRepository.countMapsWithMorePeopleThan(people);
        return (int) Math.min(100, Math.max(1, Math.round((better + 1) * 100.0 / totalMaps)));
    }

    private MapView toView(CoupleMap map, boolean host) {
        List<CoupleMapPerson> rows = coupleMapPersonRepository.findByMap_IdOrderByScoreDescCreatedAtAsc(map.getId());
        Sigungu sigungu = regionCatalog.fromCode(map.getHostSigunguCode());
        var hostProfile = birthFlavorService.profile(map.getHostBirthDate());
        Map<Long, String> comments = commentsOf(map, rows);
        List<MapPersonView> people = rows.stream()
                .map(person -> toPerson(person, map, comments.get(person.getId())))
                .sorted(this::compareRank)
                .toList();
        return new MapView(
                map.getId(),
                map.getHostName(),
                regionCatalog.displayName(sigungu),
                sigungu.sidoCode(),
                sigungu.code(),
                shareUrl(map.getId()),
                host,
                map.getUserId() != null && !map.getUserId().isBlank(),
                people.size(),
                countsOf(people),
                animalCountsOf(hostProfile, rows),
                people,
                map.getHostBirthDate() == null ? null : map.getHostBirthDate().toString(),
                hostProfile == null ? null : hostProfile.animalName(),
                hostProfile == null ? null : hostProfile.animalEmoji(),
                hostProfile == null ? null : hostProfile.starSign(),
                hostProfile == null ? null : hostProfile.starEmoji(),
                conquestOf(map, rows),
                map.getHostMbti(),
                mbtiCompatibilityService.headline(
                        map.getHostMbti(),
                        rows.stream().map(CoupleMapPerson::getMbti).toList()
                )
        );
    }

    private MapSummary toSummary(CoupleMap map) {
        return new MapSummary(
                map.getId(),
                map.getHostName(),
                regionCatalog.displayName(map.getHostSigunguCode()),
                (int) coupleMapPersonRepository.countByMap_Id(map.getId()),
                shareUrl(map.getId())
        );
    }

    private CreatedMapResponse toCreated(CoupleMap map) {
        return new CreatedMapResponse(
                map.getId(),
                map.getHostName(),
                map.getHostSigunguCode(),
                map.getHostToken(),
                shareUrl(map.getId())
        );
    }

    /** 들어온 순서로 멘트를 골라야 새 친구가 와도 앞사람 멘트가 안 바뀜 */
    private Map<Long, String> commentsOf(CoupleMap map, List<CoupleMapPerson> rows) {
        List<CoupleMapPerson> joined = rows.stream()
                .sorted(Comparator.comparing(
                                CoupleMapPerson::getCreatedAt,
                                Comparator.nullsLast(Comparator.<LocalDateTime>naturalOrder()))
                        .thenComparing(CoupleMapPerson::getId))
                .toList();
        List<String> lines = birthFlavorService.rankComments(
                map.getHostBirthDate(),
                joined.stream()
                        .map(person -> new BirthFlavorService.CommentTarget(
                                person.getPersonName(),
                                person.getBirthDate(),
                                RelationLabel.shown(person.getScore(), person.getReverseScore())))
                        .toList());
        Map<Long, String> comments = new HashMap<>();
        for (int index = 0; index < joined.size(); index++) {
            comments.put(joined.get(index).getId(), lines.get(index));
        }
        return comments;
    }

    private String commentOf(List<MapPersonView> people, Long personId) {
        return people.stream()
                .filter(item -> item.id().equals(personId))
                .map(MapPersonView::comment)
                .findFirst()
                .orElse(null);
    }

    private MapPersonView toPerson(CoupleMapPerson person, CoupleMap map, String comment) {
        RelationLabel label = RelationLabel.fromScore(person.getScore());
        RelationLabel reverse = RelationLabel.fromScore(person.getReverseScore());
        Sigungu sigungu = regionCatalog.fromCode(person.getSigunguCode());
        var profile = birthFlavorService.profile(person.getBirthDate());
        var mbti = mbtiCompatibilityService.calculate(map.getHostMbti(), person.getMbti());
        return new MapPersonView(
                person.getId(),
                person.getPersonName(),
                regionCatalog.displayName(sigungu),
                sigungu.sidoCode(),
                sigungu.code(),
                person.getScore(),
                label.displayName(),
                label.mapColor(),
                person.getReverseScore(),
                reverse.displayName(),
                reverse.mapColor(),
                profile == null ? null : profile.animalName(),
                profile == null ? null : profile.animalEmoji(),
                profile == null ? null : profile.starSign(),
                profile == null ? null : profile.starEmoji(),
                person.getBirthDate() == null ? null : person.getBirthDate().toString(),
                comment,
                person.getCreatedAt(),
                person.getMbti(),
                mbti == null ? null : mbti.score(),
                mbti == null ? null : mbti.label(),
                mbti == null ? null : mbti.color()
        );
    }

    private int compareRank(MapPersonView a, MapPersonView b) {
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
        return a.createdAt().compareTo(b.createdAt());
    }

    private List<SampleLabelCount> countsOf(List<MapPersonView> people) {
        Map<String, Long> grouped = people.stream()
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

    private List<AnimalCount> animalCountsOf(
            BirthFlavorService.BirthProfile hostProfile,
            List<CoupleMapPerson> rows
    ) {
        EnumMap<ZodiacAnimal, Integer> grouped = new EnumMap<>(ZodiacAnimal.class);
        if (hostProfile != null) {
            grouped.merge(hostProfile.animal(), 1, Integer::sum);
        }
        for (CoupleMapPerson person : rows) {
            var profile = birthFlavorService.profile(person.getBirthDate());
            if (profile != null) {
                grouped.merge(profile.animal(), 1, Integer::sum);
            }
        }
        return grouped.entrySet().stream()
                .sorted(Comparator
                        .<Map.Entry<ZodiacAnimal, Integer>>comparingInt(Map.Entry::getValue)
                        .reversed()
                        .thenComparingInt(entry -> entry.getKey().ordinal()))
                .map(entry -> new AnimalCount(
                        entry.getKey().displayName(),
                        entry.getKey().emoji(),
                        entry.getValue()
                ))
                .toList();
    }

    private String requireName(String value) {
        String name = nameCompatibilityService.normalize(value);
        if (name.length() < 2) {
            throw new IllegalArgumentException("한글 닉네임을 두 글자 이상 적어 주세요.");
        }
        if (name.length() > 8) {
            throw new IllegalArgumentException("닉네임은 여덟 글자까지예요.");
        }
        return name;
    }

    private String rankLabel(MapPersonView person) {
        return RelationLabel.shown(person.score(), person.reverseScore()).displayName();
    }

    private String shareUrl(String mapId) {
        return SHARE_BASE + mapId;
    }
}
