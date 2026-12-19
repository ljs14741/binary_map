package com.example.map.config;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

// 카카오 로그인 뒤 원래 보던 주소(세션 LOGIN_NEXT)로 돌려보냄. 바깥 주소로는 안 보냄
// 화면이 결과를 알리게 주소에 login=ok 를 붙임 (취소·실패는 KakaoLoginFailureHandler 가 cancel·fail)
@Component
public class KakaoLoginSuccessHandler implements AuthenticationSuccessHandler {

    public static final String NEXT_KEY = "LOGIN_NEXT";

    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) throws IOException, ServletException {
        response.sendRedirect(withLoginState(takeNext(request), "ok"));
    }

    public static boolean isSafeNext(String next) {
        return next != null && next.startsWith("/") && !next.startsWith("//") && !next.contains("://");
    }

    /** 세션의 돌아갈 주소를 꺼내고 지움. 없거나 안전하지 않으면 메인 */
    public static String takeNext(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        String next = session == null ? null : (String) session.getAttribute(NEXT_KEY);
        if (session != null) {
            session.removeAttribute(NEXT_KEY);
        }
        return isSafeNext(next) ? next : "/";
    }

    /** "/m/1#a" → "/m/1?login=ok#a". 해시 앞에 붙여야 화면에서 읽힘 */
    public static String withLoginState(String next, String state) {
        int hashAt = next.indexOf('#');
        String path = hashAt < 0 ? next : next.substring(0, hashAt);
        String hash = hashAt < 0 ? "" : next.substring(hashAt);
        return path + (path.contains("?") ? "&" : "?") + "login=" + state + hash;
    }
}
