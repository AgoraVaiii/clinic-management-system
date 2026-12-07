package com.clinic.api.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/** CORS settings for the clinic frontend and API. */
@Configuration
public class WebSecurityConfig {
    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
            .cors(Customizer.withDefaults())
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.POST, "/api/demo/auth/login").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/demo/requests", "/api/demo/requests/").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/demo/requests/**").permitAll()
                .requestMatchers("/api/demo/auth/accounts", "/api/demo/auth/accounts/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST,
                    "/api/demo/clinic-requests/*/accept",
                    "/api/demo/clinic-requests/*/decline",
                    "/api/demo/clinic-requests/*/cancel",
                    "/api/demo/clinic-requests/*/complete-intake")
                    .hasAnyRole("CLINICIAN", "ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/demo/clinic-requests/specialist-queue/*/complete-doctor")
                    .hasAnyRole("DOCTOR", "ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/demo/clinic-requests/specialist-queue/*/complete-dentist")
                    .hasAnyRole("DENTIST", "ADMIN")
                .anyRequest().authenticated()
            )
            .httpBasic(Customizer.withDefaults())
            .build();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.of(
            "http://localhost:5173",
            "https://clinic-management-system-3cu6.vercel.app",
            "https://clinic-management-system-3cu6-*.vercel.app"
        ));
        configuration.setAllowedMethods(List.of("GET", "POST", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Content-Type", "Authorization"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/demo/**", configuration);
        return source;
    }
}
