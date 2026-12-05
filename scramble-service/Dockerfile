FROM gradle:8.14.8-jdk17-noble AS builder

COPY . /home/gradle/project
WORKDIR /home/gradle/project

RUN gradle bootJar --no-daemon

FROM eclipse-temurin:17.0.21.1_2-jre-noble

COPY --from=builder /home/gradle/project/build/libs/*.jar app.jar

ENTRYPOINT ["java", "-jar", "/app.jar"]
