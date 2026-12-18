package com.example.map.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.ResourceUrlEncodingFilter;
import org.springframework.web.servlet.resource.VersionResourceResolver;

import java.util.concurrent.TimeUnit;

/**
 * css·js·img 는 주소에 내용 해시를 붙여(main-1a2b….css) 1년 캐시함
 * 파일이 바뀌면 주소가 바뀌니 Cloudflare·브라우저에 예전 파일이 남아도 안 섞임
 * 그래서 템플릿에서 정적 파일은 꼭 @{/js/…} 로 적어야 함(해시 주소로 바뀜). 그냥 "/js/…" 로 적으면 1년 동안 안 바뀔 수 있음
 */
@Configuration
public class StaticCacheConfig implements WebMvcConfigurer {

    private static final String[] VERSIONED = {"css", "js", "img"};

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        for (String dir : VERSIONED) {
            registry.addResourceHandler("/" + dir + "/**")
                    .addResourceLocations("classpath:/static/" + dir + "/")
                    .setCacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic().immutable())
                    .resourceChain(true)
                    .addResolver(new VersionResourceResolver().addContentVersionStrategy("/**"));
        }
    }

    /** 템플릿의 @{/js/map-app.js} 를 해시 붙은 주소로 바꿔 줌 */
    @Bean
    public ResourceUrlEncodingFilter resourceUrlEncodingFilter() {
        return new ResourceUrlEncodingFilter();
    }
}
