-- 예전 MapSchemaPatch 가 앱이 켜질 때마다 하던 변경을 SQL 로 옮김
-- 운영 map DB 에는 이미 반영돼 있음 (2026-12-13 백업의 CREATE TABLE 로 확인). 기록용이라 다시 실행하지 않음
-- 1. MBTI 칸 추가 (성격 궁합용, 없으면 생략)
ALTER TABLE couple_map ADD COLUMN host_mbti CHAR(4) NULL;
ALTER TABLE couple_map_person ADD COLUMN mbti CHAR(4) NULL;
-- 2. 로그인 안 한 사람도 지도를 만들 수 있게 user_id 를 NULL 허용
ALTER TABLE couple_map MODIFY user_id VARCHAR(64) NULL;
