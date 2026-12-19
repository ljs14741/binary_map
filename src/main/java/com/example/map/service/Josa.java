package com.example.map.service;

/** 이름·낱말 뒤 조사를 받침에 맞춰 붙임. map-app.js 의 MapApp.josa 와 같은 규칙 */
final class Josa {

    private Josa() {
    }

    /** 영문·숫자는 읽는 소리로 판단 (L·M·N·R, 0·1·3·6·7·8 은 받침) */
    static boolean hasBatchim(String word) {
        if (word == null || word.isBlank()) {
            return false;
        }
        String trimmed = word.trim();
        char last = trimmed.charAt(trimmed.length() - 1);
        if (last >= 0xAC00 && last <= 0xD7A3) {
            return (last - 0xAC00) % 28 > 0;
        }
        return "lmnrLMNR013678".indexOf(last) >= 0;
    }

    /** of("용", "이랑", "랑") → "용이랑" */
    static String of(String word, String withBatchim, String without) {
        return word + (hasBatchim(word) ? withBatchim : without);
    }
}
