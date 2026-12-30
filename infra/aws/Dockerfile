FROM maven:3.9-eclipse-temurin-25 AS build

WORKDIR /workspace
ENV MAVEN_OPTS="-Xms64m -Xmx256m -XX:MaxMetaspaceSize=160m"
COPY pom.xml ./
COPY src ./src
RUN mvn --batch-mode --no-transfer-progress -DskipTests package

FROM eclipse-temurin:25-jre

WORKDIR /app
RUN useradd --system --create-home --home-dir /app biosdeck
COPY --from=build --chown=biosdeck:biosdeck /workspace/target/backend-0.1.0-SNAPSHOT.jar /app/backend.jar
USER biosdeck

EXPOSE 8080
ENTRYPOINT ["java", "-Xms128m", "-Xmx384m", "-XX:MaxMetaspaceSize=160m", "-XX:ReservedCodeCacheSize=64m", "-XX:MaxDirectMemorySize=64m", "-Xss512k", "-XX:+ExitOnOutOfMemoryError", "-jar", "/app/backend.jar"]
