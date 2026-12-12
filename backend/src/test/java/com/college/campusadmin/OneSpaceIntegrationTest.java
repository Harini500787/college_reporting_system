
package com.college.campusadmin;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.json.JsonParser;
import org.springframework.boot.json.JsonParserFactory;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class OneSpaceIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final HttpClient http = HttpClient.newHttpClient();
    private final JsonParser jsonParser = JsonParserFactory.getJsonParser();

    private Long createdIssueId;
    private Long createdBookingId;
    private Long createdNotificationId;
    private Long createdStudentUserId;
    private String createdStudentRegistryId;

    @AfterEach
    void cleanupTestRecords() {

        if (createdIssueId != null) {
            jdbcTemplate.update(
                    "DELETE FROM issue_history WHERE issue_id = ?",
                    createdIssueId
            );

            jdbcTemplate.update(
                    "DELETE FROM issue_assignments WHERE issue_id = ?",
                    createdIssueId
            );

            jdbcTemplate.update(
                    "DELETE FROM issues WHERE id = ?",
                    createdIssueId
            );
        }

        if (createdBookingId != null) {
            jdbcTemplate.update(
                    "DELETE FROM bookings WHERE id = ?",
                    createdBookingId
            );
        }

        if (createdNotificationId != null) {
            jdbcTemplate.update(
                    "DELETE FROM notifications WHERE id = ?",
                    createdNotificationId
            );
        }

        if (createdStudentUserId != null) {
            jdbcTemplate.update(
                    "DELETE FROM users WHERE user_id = ?",
                    createdStudentUserId
            );
        }

        if (createdStudentRegistryId != null) {
            jdbcTemplate.update(
                    "DELETE FROM student_registry WHERE student_id = ?",
                    createdStudentRegistryId
            );
        }
    }

    @Test
    void fullEndToEndWorkflow_authComplaintsBookingsTimetableAndRbac()
            throws Exception {

        // 1. Unauthenticated requests must be rejected with 401

        HttpResponse<String> unauthIssues = get("/api/issues", null);

        assertThat(unauthIssues.statusCode()).isEqualTo(401);

        // 2. Create a temporary eligible student registry record

        String uniqueSuffix = String.valueOf(System.currentTimeMillis());

        createdStudentRegistryId = "INT" + uniqueSuffix;

        String studentEmail = "inttest_" + uniqueSuffix + "@campus.edu";

        jdbcTemplate.update("""
                INSERT INTO student_registry
                (student_id, full_name, official_email, department,
                 year_of_study, eligibility_status)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                createdStudentRegistryId,
                "Integration Student",
                studentEmail,
                "CSE",
                3,
                "ELIGIBLE"
        );

        // Register student using the current registration request format

        String registerBody = """
                {
                  "registerNumber": "%s",
                  "email": "%s",
                  "password": "Password@123",
                  "confirmPassword": "Password@123"
                }
                """.formatted(createdStudentRegistryId, studentEmail);

        HttpResponse<String> registerRes =
                post("/api/auth/register", registerBody, null);

        assertThat(registerRes.statusCode())
                .withFailMessage(
                        "Student registration failed. Response: %s",
                        registerRes.body()
                )
                .isEqualTo(201);

        Map<String, Object> registerMap =
                jsonParser.parseMap(registerRes.body());

        createdStudentUserId =
                ((Number) registerMap.get("userId")).longValue();

        assertThat(registerMap.get("role")).isEqualTo("STUDENT");

        // Duplicate registration must fail with 409 Conflict

        HttpResponse<String> dupRegisterRes =
                post("/api/auth/register", registerBody, null);

        assertThat(dupRegisterRes.statusCode()).isEqualTo(409);

        // Invalid login must fail with 401

        HttpResponse<String> badLogin = post(
                "/api/auth/login",
                """
                {"email": "%s", "password": "WrongPassword"}
                """.formatted(studentEmail),
                null
        );

        assertThat(badLogin.statusCode()).isEqualTo(401);

        // 3. Login as Student, Admin, Staff 1, Staff 2

        String studentToken =
                loginAndGetToken(studentEmail, "Password@123");

        String adminToken =
                loginAndGetToken("admin@onespace.edu", "Admin@123");

        String staff1Token =
                loginAndGetToken("staff@onespace.edu", "Staff@123");

        String staff2Token =
                loginAndGetToken("staff2@onespace.edu", "Staff@123");

        // Verify Student profile

        HttpResponse<String> profileRes =
                get("/api/users/profile", studentToken);

        assertThat(profileRes.statusCode()).isEqualTo(200);

        assertThat(jsonParser.parseMap(profileRes.body()).get("email"))
                .isEqualTo(studentEmail);

        // Verify reference endpoints

        HttpResponse<String> catRes =
                get("/api/categories", studentToken);

        assertThat(catRes.statusCode()).isEqualTo(200);

        List<Object> categories =
                jsonParser.parseList(catRes.body());

        assertThat(categories).isNotEmpty();

        Long firstCategoryId =
                ((Number) ((Map<?, ?>) categories.get(0)).get("id"))
                        .longValue();

        HttpResponse<String> venuesRes =
                get("/api/venues", studentToken);

        assertThat(venuesRes.statusCode()).isEqualTo(200);

        List<Object> venues =
                jsonParser.parseList(venuesRes.body());

        assertThat(venues).isNotEmpty();

        Long firstVenueId =
                ((Number) ((Map<?, ?>) venues.get(0)).get("id"))
                        .longValue();

        // 4. Student submits a complaint

        HttpResponse<String> createIssueRes = post(
                "/api/issues",
                """
                {
                  "title": "Integration Test AC Leak",
                  "description": "Water is dripping from the classroom air conditioner unit.",
                  "location": "Room 301",
                  "priority": "HIGH",
                  "categoryId": %d
                }
                """.formatted(firstCategoryId),
                studentToken
        );

        assertThat(createIssueRes.statusCode()).isEqualTo(201);

        Map<String, Object> createdIssue =
                jsonParser.parseMap(createIssueRes.body());

        createdIssueId =
                ((Number) createdIssue.get("id")).longValue();

        assertThat(createdIssue.get("status")).isEqualTo("OPEN");

        assertThat(
                ((Number) createdIssue.get("reportedByUserId")).longValue()
        ).isEqualTo(createdStudentUserId);

        // 5. RBAC enforcement

        assertThat(get("/api/users", studentToken).statusCode())
                .isEqualTo(403);

        assertThat(
                post(
                        "/api/issues/" + createdIssueId + "/assign",
                        "{\"staffUserId\": 1}",
                        studentToken
                ).statusCode()
        ).isEqualTo(403);

        assertThat(
                patch(
                        "/api/issues/" + createdIssueId + "/status",
                        "{\"status\": \"RESOLVED\"}",
                        studentToken
                ).statusCode()
        ).isEqualTo(403);

        // 6. Admin fetches staff list and assigns complaint to Staff 1

        HttpResponse<String> staffListRes =
                get("/api/users/staff", adminToken);

        assertThat(staffListRes.statusCode()).isEqualTo(200);

        List<Object> staffList =
                jsonParser.parseList(staffListRes.body());

        Long staff1Id = staffList.stream()
                .map(o -> (Map<?, ?>) o)
                .filter(m -> "staff@onespace.edu".equals(m.get("email")))
                .map(m -> ((Number) m.get("userId")).longValue())
                .findFirst()
                .orElseThrow();

        HttpResponse<String> assignRes = post(
                "/api/issues/" + createdIssueId + "/assign",
                """
                {"staffUserId": %d, "note": "Please inspect Room 301 AC"}
                """.formatted(staff1Id),
                adminToken
        );

        assertThat(assignRes.statusCode()).isEqualTo(200);

        assertThat(jsonParser.parseMap(assignRes.body()).get("status"))
                .isEqualTo("ASSIGNED");

        // 7. Staff 2 cannot access Staff 1's complaint

        assertThat(
                get("/api/issues/" + createdIssueId, staff2Token).statusCode()
        ).isEqualTo(403);

        assertThat(
                patch(
                        "/api/issues/" + createdIssueId + "/status",
                        "{\"status\": \"RESOLVED\"}",
                        staff2Token
                ).statusCode()
        ).isEqualTo(403);

        // 8. Staff 1 views and resolves assigned complaint

        HttpResponse<String> staff1Issues =
                get("/api/issues", staff1Token);

        assertThat(staff1Issues.statusCode()).isEqualTo(200);

        assertThat(staff1Issues.body())
                .contains("Integration Test AC Leak");

        HttpResponse<String> resolveRes = patch(
                "/api/issues/" + createdIssueId + "/status",
                """
                {"status": "RESOLVED", "remarks": "Drainage pipe cleared and tested"}
                """,
                staff1Token
        );

        assertThat(resolveRes.statusCode()).isEqualTo(200);

        assertThat(jsonParser.parseMap(resolveRes.body()).get("status"))
                .isEqualTo("RESOLVED");

        // 9. Student tracks complaint, history and statistics

        HttpResponse<String> studentTrack =
                get("/api/issues/" + createdIssueId, studentToken);

        assertThat(studentTrack.statusCode()).isEqualTo(200);

        assertThat(jsonParser.parseMap(studentTrack.body()).get("status"))
                .isEqualTo("RESOLVED");

        HttpResponse<String> historyRes =
                get("/api/issues/" + createdIssueId + "/history", studentToken);

        assertThat(historyRes.statusCode()).isEqualTo(200);

        assertThat(jsonParser.parseList(historyRes.body()))
                .hasSizeGreaterThanOrEqualTo(3);

        HttpResponse<String> adminStatsRes =
                get("/api/issues/stats", adminToken);

        assertThat(adminStatsRes.statusCode()).isEqualTo(200);

        Map<String, Object> adminStats =
                jsonParser.parseMap(adminStatsRes.body());

        assertThat(((Number) adminStats.get("totalStudents")).longValue())
                .isGreaterThanOrEqualTo(1L);

        assertThat(((Number) adminStats.get("totalStaff")).longValue())
                .isGreaterThanOrEqualTo(2L);

        // 10. Booking workflow: create, conflict, approve and cancel

        LocalDateTime start = LocalDateTime.now()
                .plusDays(5)
                .withHour(10)
                .withMinute(0)
                .withSecond(0)
                .withNano(0);

        LocalDateTime end = start.plusHours(2);

        String startStr =
                start.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);

        String endStr =
                end.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);

        HttpResponse<String> bookingRes = post(
                "/api/bookings",
                """
                {
                  "eventTitle": "Integration Tech Meetup",
                  "venueId": %d,
                  "quantity": 1,
                  "startTime": "%s",
                  "endTime": "%s"
                }
                """.formatted(firstVenueId, startStr, endStr),
                studentToken
        );

        assertThat(bookingRes.statusCode()).isEqualTo(201);

        Map<String, Object> bookingMap =
                jsonParser.parseMap(bookingRes.body());

        createdBookingId =
                ((Number) bookingMap.get("id")).longValue();

        assertThat(bookingMap.get("status")).isEqualTo("PENDING");

        // Overlapping booking must fail with 409 Conflict

        HttpResponse<String> overlapRes = post(
                "/api/bookings",
                """
                {
                  "eventTitle": "Conflicting Event",
                  "venueId": %d,
                  "quantity": 1,
                  "startTime": "%s",
                  "endTime": "%s"
                }
                """.formatted(firstVenueId, startStr, endStr),
                studentToken
        );

        assertThat(overlapRes.statusCode()).isEqualTo(409);

        // Admin approves booking

        HttpResponse<String> approveRes = patch(
                "/api/bookings/" + createdBookingId + "/status",
                "{\"status\": \"APPROVED\"}",
                adminToken
        );

        assertThat(approveRes.statusCode()).isEqualTo(200);

        assertThat(jsonParser.parseMap(approveRes.body()).get("status"))
                .isEqualTo("APPROVED");

        // Student cancels own booking

        HttpResponse<String> cancelRes = patch(
                "/api/bookings/" + createdBookingId + "/cancel",
                "{}",
                studentToken
        );

        assertThat(cancelRes.statusCode()).isEqualTo(200);

        assertThat(jsonParser.parseMap(cancelRes.body()).get("status"))
                .isEqualTo("CANCELLED");

        // 11. Timetable and classroom notification workflow

        HttpResponse<String> ttRes =
                get("/api/timetable", studentToken);

        assertThat(ttRes.statusCode()).isEqualTo(200);

        assertThat(jsonParser.parseList(ttRes.body())).isNotEmpty();

        HttpResponse<String> notifRes = post(
                "/api/timetable/notifications",
                """
                {
                  "subject": "Algorithms",
                  "day": "Monday",
                  "oldRoom": "Room 201",
                  "newRoom": "Room 405",
                  "time": "10:00"
                }
                """,
                adminToken
        );

        assertThat(notifRes.statusCode()).isEqualTo(201);

        createdNotificationId =
                ((Number) jsonParser.parseMap(notifRes.body()).get("id"))
                        .longValue();
    }

    private String loginAndGetToken(String email, String password)
            throws Exception {

        HttpResponse<String> res = post(
                "/api/auth/login",
                "{\"email\":\"%s\",\"password\":\"%s\"}"
                        .formatted(email, password),
                null
        );

        assertThat(res.statusCode()).isEqualTo(200);

        return (String) jsonParser.parseMap(res.body()).get("token");
    }

    private HttpResponse<String> get(String path, String token)
            throws Exception {

        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .GET();

        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }

        return http.send(
                builder.build(),
                HttpResponse.BodyHandlers.ofString()
        );
    }

    private HttpResponse<String> post(
            String path,
            String json,
            String token
    ) throws Exception {

        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json));

        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }

        return http.send(
                builder.build(),
                HttpResponse.BodyHandlers.ofString()
        );
    }

    private HttpResponse<String> patch(
            String path,
            String json,
            String token
    ) throws Exception {

        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .method("PATCH", HttpRequest.BodyPublishers.ofString(json));

        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }

        return http.send(
                builder.build(),
                HttpResponse.BodyHandlers.ofString()
        );
    }
}
