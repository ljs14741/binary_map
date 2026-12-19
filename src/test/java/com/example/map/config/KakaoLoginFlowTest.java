package com.example.map.config;

import com.example.map.controller.KakaoLoginController;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// 카카오 동의 화면에서 취소·실패했을 때 영어 기본 페이지 대신 보던 화면으로 돌아오는지. 카카오 서버는 안 부름
@WebMvcTest(KakaoLoginController.class)
@Import({SecurityConfig.class, KakaoLoginSuccessHandler.class, KakaoLoginFailureHandler.class})
class KakaoLoginFlowTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void cancelOnKakaoReturnsToSavedPage() throws Exception {
        MockHttpSession session = new MockHttpSession();
        String state = startLogin(session, "/m/abc");

        mvc.perform(get("/login/oauth2/code/kakao")
                        .param("error", "access_denied")
                        .param("error_description", "User denied access")
                        .param("state", state)
                        .session(session))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/m/abc?login=cancel"));
    }

    @Test
    void cancelKeepsHashForMainCreateCard() throws Exception {
        MockHttpSession session = new MockHttpSession();
        String state = startLogin(session, "/#create-map");

        mvc.perform(get("/login/oauth2/code/kakao")
                        .param("error", "access_denied")
                        .param("state", state)
                        .session(session))
                .andExpect(redirectedUrl("/?login=cancel#create-map"));
    }

    @Test
    void brokenLoginWithoutSavedRequestGoesHomeAsFail() throws Exception {
        // 인앱 브라우저가 세션을 잃으면 저장된 로그인 요청이 없음
        mvc.perform(get("/login/oauth2/code/kakao").param("code", "x").param("state", "unknown"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/?login=fail"));
    }

    @Test
    void unsafeNextIsIgnoredOnCancel() throws Exception {
        MockHttpSession session = new MockHttpSession();
        String state = startLogin(session, "//evil.com");

        mvc.perform(get("/login/oauth2/code/kakao")
                        .param("error", "access_denied")
                        .param("state", state)
                        .session(session))
                .andExpect(redirectedUrl("/?login=cancel"));
    }

    @Test
    void springDefaultLoginPageIsGone() throws Exception {
        MvcResult result = mvc.perform(get("/login").param("error", "")).andReturn();
        assertThat(result.getResponse().getContentAsString()).doesNotContain("Login with OAuth 2.0");
        assertThat(result.getResponse().getStatus()).isNotEqualTo(200);
    }

    /** /login/kakao → /oauth2/authorization/kakao → 카카오 주소의 state 를 돌려줌 */
    private String startLogin(MockHttpSession session, String next) throws Exception {
        mvc.perform(get("/login/kakao").param("next", next).session(session))
                .andExpect(redirectedUrl("/oauth2/authorization/kakao"));
        String kakaoUrl = mvc.perform(get("/oauth2/authorization/kakao").session(session))
                .andExpect(status().is3xxRedirection())
                .andReturn().getResponse().getRedirectedUrl();
        assertThat(kakaoUrl).contains("kauth.kakao.com");
        String state = UriComponentsBuilder.fromUriString(kakaoUrl).build().getQueryParams().getFirst("state");
        return URLDecoder.decode(state, StandardCharsets.UTF_8);
    }
}
