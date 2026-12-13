package com.example.map.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

// 지도 방 하나. 고정 길이 칸(방 ID·토큰·시군구·MBTI)은 DB 가 char 라 @JdbcTypeCode(CHAR) 로 맞춤 (ddl-auto validate)
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "couple_map")
public class CoupleMap {

    @Id
    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "couple_map_id", length = 36)
    private String id;

    @Column(name = "host_name", nullable = false, length = 50)
    private String hostName;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "host_sigungu_code", nullable = false, length = 5)
    private String hostSigunguCode;

    @Column(name = "host_birth_date")
    private LocalDate hostBirthDate;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "host_mbti", length = 4)
    private String hostMbti;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "host_token", nullable = false, length = 36)
    private String hostToken;

    @Column(name = "user_id", length = 64)
    private String userId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
