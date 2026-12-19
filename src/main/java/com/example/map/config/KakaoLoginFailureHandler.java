package com.example.map.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

// 카카오 화면에서 취소하거나 로그인이 깨지면 영어 기본 로그인 페이지 대신 보던 화면으로 돌려보냄
@Component
public class KakaoLoginFailureHandler implements AuthenticationFailureHandler {

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException exception
    ) throws IOException {
        String state = isCancel(exception) ? "cancel" : "fail";
        response.sendRedirect(KakaoLoginSuccessHandler.withLoginState(KakaoLoginSuccessHandler.takeNext(request), state));
    }

    /** 동의 화면에서 취소하면 카카오가 error=access_denied 로 돌려보냄 */
    static boolean isCancel(AuthenticationException exception) {
        return exception instanceof OAuth2AuthenticationException oauth
                && "access_denied".equals(oauth.getError().getErrorCode());
    }
}
