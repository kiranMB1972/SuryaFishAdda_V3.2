# Surya Fish Adda - Render (Docker web service). The React front end is already built into src/main/resources/static,
# so only Maven + Java 21 are needed here (no Node).
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml ./
COPY src ./src
COPY services ./services
RUN mvn -q -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/SuryaFishAdda.jar app.jar
# Render gives the port in $PORT; the app reads FISHADDA_PORT. Small heap for the free 512 MB instance.
# TieredStopAtLevel=1: far less JIT work on the free instance's tiny CPU; Xss small to save memory
ENV JAVA_OPTS="-Xmx340m -Xss512k -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:CICompilerCount=1"
EXPOSE 8093
CMD ["sh", "-c", "FISHADDA_PORT=${PORT:-8093} exec java $JAVA_OPTS -jar app.jar"]
