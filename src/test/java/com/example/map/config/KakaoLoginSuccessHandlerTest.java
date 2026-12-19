package com.example.map.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.TestingAuthenticationToken;

import static org.assertj.core.api.Assertions.assertThat;

class KakaoLoginSuccessHandlerTest {

    private final KakaoLoginSuccessHandler handler = new KakaoLoginSuccessHandler();

    @Test
    void returnsToSavedPageWithOkBeforeHash() throws Exception {
        assertThat(redirectAfterSuccess("/#create-map")).isEqualTo("/?login=ok#create-map");
        assertThat(redirectAfterSuccess("/m/abc")).isEqualTo("/m/abc?login=ok");
        assertThat(redirectAfterSuccess("/m/abc?new=1")).isEqualTo("/m/abc?new=1&login=ok");
    }

    @Test
    void unsafeOrMissingNextGoesHome() throws Exception {
        assertThat(redirectAfterSuccess("//evil.com")).isEqualTo("/?login=ok");
        assertThat(redirectAfterSuccess("https://evil.com")).isEqualTo("/?login=ok");
        assertThat(redirectAfterSuccess(null)).isEqualTo("/?login=ok");
    }

    @Test
    void nextIsUsedOnce() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.getSession(true).setAttribute(KakaoLoginSuccessHandler.NEXT_KEY, "/m/abc");
        handler.onAuthenticationSuccess(request, new MockHttpServletResponse(), new TestingAuthenticationToken("u", "p"));
        assertThat(request.getSession().getAttribute(KakaoLoginSuccessHandler.NEXT_KEY)).isNull();
    }

    private String redirectAfterSuccess(String next) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        if (next != null) {
            request.getSession(true).setAttribute(KakaoLoginSuccessHandler.NEXT_KEY, next);
        }
        MockHttpServletResponse response = new MockHttpServletResponse();
        handler.onAuthenticationSuccess(request, response, new TestingAuthenticationToken("u", "p"));
        return response.getRedirectedUrl();
    }
}
