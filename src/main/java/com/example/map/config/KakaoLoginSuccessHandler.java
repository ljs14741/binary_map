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
@Component
public class KakaoLoginSuccessHandler implements AuthenticationSuccessHandler {

    public static final String NEXT_KEY = "LOGIN_NEXT";

    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) throws IOException, ServletException {
        HttpSession session = request.getSession(false);
        String next = session == null ? null : (String) session.getAttribute(NEXT_KEY);
        if (session != null) {
            session.removeAttribute(NEXT_KEY);
        }
        if (!isSafeNext(next)) {
            next = "/";
        }
        response.sendRedirect(next);
    }

    public static boolean isSafeNext(String next) {
        return next != null && next.startsWith("/") && !next.startsWith("//") && !next.contains("://");
    }
}
