package in.rentledger.controller;

import in.rentledger.config.SecurityConfig.AdminProperties;
import in.rentledger.config.SecurityConfig.JwtProperties;
import in.rentledger.dto.AuthDtos.LoginRequest;
import in.rentledger.dto.AuthDtos.LoginResponse;
import in.rentledger.security.JwtService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final AdminProperties adminProperties;
    private final JwtProperties jwtProperties;

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(request.email(), request.password()));
        return new LoginResponse(jwtService.createToken(adminProperties.getEmail()), adminProperties.getEmail(), "Bearer", jwtProperties.getExpirationMinutes() * 60);
    }
}
