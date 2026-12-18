# 짝꿍지도 (binary_map)
이름 궁합 점수를 보고, 친구들이 사는 동네가 지도에 칠해지는 소셜 웹 서비스. 검색용 이름은 "이름궁합". · https://map.binaryworld.kr

## 실행
- 필요: Java 17, 로컬 MySQL 의 `map` DB
- 설정: `SPRING_DATASOURCE_URL`·`SPRING_DATASOURCE_USERNAME`·`SPRING_DATASOURCE_PASSWORD`, 카카오 로그인 키 환경변수 (값은 여기 안 적음. `application.yml` 에는 로컬 기본값만 있고 운영에서는 환경변수가 덮어씀)
- `./gradlew bootRun` → http://localhost:8080
- 카카오 로그인 Redirect URI (카카오 개발자 콘솔에 등록): `http://localhost:8080/login/oauth2/code/kakao`, `https://map.binaryworld.kr/login/oauth2/code/kakao`

## 배포
master 에 push → Jenkins `binaryworld-map` 잡이 `./gradlew clean build -x test` 후 Dockerfile 로 이미지 빌드 → `/home/binary/binaryworld/infra/docker-compose.yml` 의 `map` 서비스(컨테이너 `map-app`, 호스트 8087) 재시작. **push = 바로 실서비스 반영.**
운영 비밀값은 서버 `/home/binary/binaryworld/infra/.env` → compose → 환경변수. 이 저장소의 `docker-compose.yml` 은 예전 서버용이라 운영에 안 씀.

## 폴더 지도
| 기능 | 주소 | 코드 |
|---|---|---|
| 첫 화면 (궁합 보기·지도 만들기) | `/` | `controller/MapController` · `templates/main.html` · `js/main.js`·`map-app.js`·`map-board.js`·`guestbook.js` · `css/main.css` |
| 지도 방 (친구 핀) | `/m/{id}` | `MapController` · `templates/room.html` · `js/room.js`·`map-board.js` |
| 공유 이미지 | `/m/{id}/og.png` | `service/ShareImageService` |
| 지도 만들기·참여·고치기 API | `/api/maps/...` | `controller/CoupleMapApiController` · `service/CoupleMapService` · 방장 확인 `config/HostTokenSupport` |
| 이름 궁합 API | `POST /api/compatibility` | `CompatibilityApiController` · `service/NameCompatibilityService`·`MbtiCompatibilityService`·`BirthFlavorService` |
| 결과 문구 | - | `service/FlavorCopy` · 띠·별자리·MBTI·시도 값 목록 `service/*` enum |
| 카카오 로그인 | `/login/kakao` | `controller/KakaoLoginController` · `config/KakaoAuth`·`KakaoLoginSuccessHandler`·`SecurityConfig` |
| 내 정보 | `/api/me` | `MeApiController` |
| 방명록 | `/api/guestbook` | `GuestbookController` · `GuestbookService` (map DB 의 자기 테이블, 다른 사이트와 별개) |
| 시군구 경계 데이터 | - | `resources/data/sigungu.json` (만드는 스크립트 `scripts/build-korea-map.mjs`) |
| DB 테이블 | - | `entity/CoupleMap`·`CoupleMapPerson`·`Guestbook` · 변경 기록 `resources/db/*.sql` |

## 알아 둘 것
- 다른 자바 사이트와 달리 DTO 는 Java `record`, DB 는 `map` (bitcoin 아님)
- DB 설정은 `ddl-auto: validate`: 엔티티와 테이블이 다르면 **앱이 안 켜짐**. 테이블·칸을 바꾸려면 `src/main/resources/db/{날짜}_{내용}.sql` 을 만들어 **배포 전에 DB 에 먼저 실행** (코딩 표준 2.4). 고정 길이 칸은 DB 가 `char` 라 엔티티에 `@JdbcTypeCode(SqlTypes.CHAR)`

- 정적 파일(css·js·img)은 주소에 내용 해시가 붙고 1년 캐시됨(`config/StaticCacheConfig`). 템플릿에선 꼭 `@{/js/…}` 로 적고, JS 에서 받는 파일은 템플릿 `data-*` 로 해시 주소를 넘김(예: 지도 SVG `data-map-src`)

## 규칙
binary 코딩 표준: https://github.com/ljs14741/binaryworld/blob/master/CODING-STANDARD.md
