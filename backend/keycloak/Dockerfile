# agridirect-keycloak: Keycloak 26 + our phone-OTP extension + the realm file,
# built in "optimized" mode so it starts faster and uses less memory on the server.
# Keep the Keycloak tag in step with <keycloak.version> in phone-otp/pom.xml.

# 1. Build the phone-OTP extension (Java).
FROM maven:3.10.0-eclipse-temurin-27 AS extension
WORKDIR /src
COPY phone-otp/pom.xml ./
RUN mvn -B -q dependency:go-offline
COPY phone-otp/src ./src
RUN mvn -B -q package -DskipTests

# 2. Build Keycloak with the extension and the build-time options.
FROM quay.io/keycloak/keycloak:26.8.3 AS builder
ENV KC_DB=postgres \
    KC_HEALTH_ENABLED=true \
    KC_METRICS_ENABLED=false \
    KC_HTTP_RELATIVE_PATH=/auth
COPY --from=extension /src/target/agridirect-phone-otp.jar /opt/keycloak/providers/
RUN /opt/keycloak/bin/kc.sh build

# 3. Run.
FROM quay.io/keycloak/keycloak:26.8.3
COPY --from=builder /opt/keycloak/ /opt/keycloak/
COPY realm/ /opt/keycloak/data/import/
ARG VERSION=dev
LABEL org.opencontainers.image.version=$VERSION
ENTRYPOINT ["/opt/keycloak/bin/kc.sh"]
CMD ["start", "--optimized", "--import-realm"]
