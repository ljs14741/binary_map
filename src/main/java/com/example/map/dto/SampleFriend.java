package com.example.map.dto;

public record SampleFriend(
        String name,
        String sido,
        String sidoCode,
        String sigunguCode,
        int score,
        String label,
        String color,
        int reverseScore,
        String reverseLabel,
        String reverseColor,
        String animal,
        String animalEmoji,
        String starSign,
        String starEmoji,
        String birthDate,
        String comment,
        String mbti,
        Integer mbtiScore,
        String mbtiLabel,
        String mbtiColor
) {
    public SampleFriend withComment(String next) {
        return new SampleFriend(name, sido, sidoCode, sigunguCode, score, label, color,
                reverseScore, reverseLabel, reverseColor, animal, animalEmoji, starSign, starEmoji,
                birthDate, next, mbti, mbtiScore, mbtiLabel, mbtiColor);
    }
}
