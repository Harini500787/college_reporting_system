package com.college.campusadmin;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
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
class StaffAndAdminFlowTest {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final HttpClient http = HttpClient.newHttpClient();
    private final JsonParser jsonParser = JsonParserFactory.getJsonParser();

    private Long approvedStaffUserId;
    private Long rejectedStaffUserId;
    private String testSuffix;

    @AfterEach
    void cleanup() {
        if (testSuffix != null) {
            jdbcTemplate.update(
                    "DELETE FROM notifications WHERE target_section = 'ADMIN_STAFF_REQUESTS' AND message LIKE ?",
                    "%" + testSuffix + "%");
        }
        if (approvedStaffUserId != null) {
            jdbcTemplate.update("DELETE FROM users WHERE user_id = ?", approvedStaffUserId);
        }
        if (rejectedStaffUserId != null) {
            jdbcTemplate.update("DELETE FROM users WHERE user_id = ?", rejectedStaffUserId);
        }
    }

    @Test
    void staffPendingRegistration_adminApprovalRejectionAndAccessControl() throws Exception {
        testSuffix = String.valueOf(System.currentTimeMillis());
        String staffEmail = "staff_req_" + testSuffix + "@onespace.edu";
        String staffId = "STF_" + testSuffix;
        String rejectedEmail = "staff_rej_" + testSuffix + "@onespace.edu";
        String rejectedStaffId = "STFR_" + testSuffix;

        // 1. Staff independently submits registration -> PENDING account, NOT active
        HttpResponse<String> regRes = post("/api/auth/register-staff", """
                {
                  "name": "Pending Applicant",
                  "email": "%s",
                  "staffId": "%s",
                  "department": "Electrical",
                  "designation": "Maintenance Engineer",
                  "password": "Password@123"
                }
                """.formatted(staffEmail, staffId), null);
        assertThat(regRes.statusCode()).isEqualTo(201);
        Map<String, Object> regMap = jsonParser.parseMap(regRes.body());
        approvedStaffUserId = ((Number) regMap.get("userId")).longValue();
        assertThat(regMap.get("role")).isEqualTo("STAFF");
        assertThat(regMap.get("approvalStatus")).isEqualTo("PENDING");
        assertThat(regMap.get("message")).asString().contains("Please wait for Admin approval");

        // Duplicate email & Staff ID rejected with 409
        assertThat(post("/api/auth/register-staff", """
                {
                  "name": "Dup Email",
                  "email": "%s",
                  "staffId": "STF_DUP_%s",
                  "department": "Electrical",
                  "designation": "Technician",
                  "password": "Password@123"
                }
                """.formatted(staffEmail, testSuffix), null).statusCode()).isEqualTo(409);
        assertThat(post("/api/auth/register-staff", """
                {
                  "name": "Dup Staff ID",
                  "email": "dup_id_%s@onespace.edu",
                  "staffId": "%s",
                  "department": "Electrical",
                  "designation": "Technician",
                  "password": "Password@123"
                }
                """.formatted(testSuffix, staffId), null).statusCode()).isEqualTo(409);

        // Staff status check endpoint reports PENDING
        HttpResponse<String> pendingStatusRes = get("/api/auth/staff-status?email=" + staffEmail, null);
        assertThat(pendingStatusRes.statusCode()).isEqualTo(200);
        assertThat(jsonParser.parseMap(pendingStatusRes.body()).get("status")).isEqualTo("PENDING");

        // 2. Pending Staff login fails with 403 exact waiting message (while wrong password fails with 401)
        HttpResponse<String> wrongPassPending = post("/api/auth/login",
                "{\"email\":\"%s\",\"password\":\"WrongPass123\"}".formatted(staffEmail), null);
        assertThat(wrongPassPending.statusCode()).isEqualTo(401);

        HttpResponse<String> pendingLogin = post("/api/auth/login",
                "{\"email\":\"%s\",\"password\":\"Password@123\"}".formatted(staffEmail), null);
        assertThat(pendingLogin.statusCode()).isEqualTo(403);
        assertThat(pendingLogin.body()).contains("Your registration is waiting for Admin approval.");

        // Unauthenticated requests to Admin approval APIs fail with 401
        assertThat(get("/api/admin/staff-requests", null).statusCode()).isEqualTo(401);
        assertThat(patch("/api/admin/staff-requests/" + approvedStaffUserId + "/approve", "{}", null).statusCode())
                .isEqualTo(401);

        // 3. Initial Admin logs in (by email and ADM-001), sees request + notification, and approves
        String adminToken = loginAndGetToken("admin@onespace.edu", "Admin@123");
        assertThat(loginAndGetToken("ADM-001", "Admin@123")).isNotBlank();

        HttpResponse<String> pendingListRes = get("/api/admin/staff-requests?status=PENDING&search=" + staffId, adminToken);
        assertThat(pendingListRes.statusCode()).isEqualTo(200);
        assertThat(pendingListRes.body()).contains(staffEmail);

        HttpResponse<String> notifRes = get("/api/admin/staff-requests/notifications", adminToken);
        assertThat(notifRes.statusCode()).isEqualTo(200);
        assertThat(notifRes.body()).contains(staffEmail);

        HttpResponse<String> approveRes = patch("/api/admin/staff-requests/" + approvedStaffUserId + "/approve", "{}", adminToken);
        assertThat(approveRes.statusCode()).isEqualTo(200);
        Map<String, Object> approvedMap = jsonParser.parseMap(approveRes.body());
        assertThat(approvedMap.get("accountStatus")).isEqualTo("ACTIVE");
        assertThat(approvedMap.get("approvalStatus")).isEqualTo("APPROVED");
        assertThat(approvedMap.get("active")).isEqualTo(true);
        assertThat(approvedMap.get("approvedBy")).isEqualTo("admin@onespace.edu");
        assertThat(approvedMap.get("approvedAt")).isNotNull();

        // 4. Approved Staff logs in and accesses Staff Portal APIs
        String staffToken = loginAndGetToken(staffEmail, "Password@123");
        assertThat(get("/api/users/profile", staffToken).statusCode()).isEqualTo(200);
        assertThat(get("/api/issues", staffToken).statusCode()).isEqualTo(200);
        assertThat(get("/api/timetable/notifications", staffToken).body()).doesNotContain(staffEmail);
        assertThat(get("/api/timetable/notifications?section=ADMIN_STAFF_REQUESTS", staffToken).body())
                .doesNotContain(staffEmail);

        // Staff cannot access Admin staff-request approval endpoints (403)
        assertThat(get("/api/admin/staff-requests", staffToken).statusCode()).isEqualTo(403);
        assertThat(patch("/api/admin/staff-requests/" + approvedStaffUserId + "/reject", "{}", staffToken).statusCode())
                .isEqualTo(403);

        // 5. Admin suspends approved Staff -> login & existing token are immediately rejected
        assertThat(patch("/api/users/staff/" + approvedStaffUserId + "/status", "{\"active\":false}", adminToken).statusCode())
                .isEqualTo(200);
        assertThat(post("/api/auth/login",
                "{\"email\":\"%s\",\"password\":\"Password@123\"}".formatted(staffEmail), null).statusCode())
                .isEqualTo(403);
        assertThat(get("/api/issues", staffToken).statusCode()).isEqualTo(401);

        // 6. Second Staff registers and Admin rejects -> login shows rejected message
        HttpResponse<String> rejRegRes = post("/api/auth/register-staff", """
                {
                  "name": "Rejected Applicant",
                  "email": "%s",
                  "staffId": "%s",
                  "department": "Network",
                  "designation": "Technician",
                  "password": "Password@123"
                }
                """.formatted(rejectedEmail, rejectedStaffId), null);
        assertThat(rejRegRes.statusCode()).isEqualTo(201);
        rejectedStaffUserId = ((Number) jsonParser.parseMap(rejRegRes.body()).get("userId")).longValue();

        HttpResponse<String> rejectRes = patch("/api/admin/staff-requests/" + rejectedStaffUserId + "/reject", "{}", adminToken);
        assertThat(rejectRes.statusCode()).isEqualTo(200);
        Map<String, Object> rejMap = jsonParser.parseMap(rejectRes.body());
        assertThat(rejMap.get("accountStatus")).isEqualTo("REJECTED");
        assertThat(rejMap.get("rejectedBy")).isEqualTo("admin@onespace.edu");
        assertThat(rejMap.get("rejectedAt")).isNotNull();

        HttpResponse<String> rejLoginRes = post("/api/auth/login",
                "{\"email\":\"%s\",\"password\":\"Password@123\"}".formatted(rejectedEmail), null);
        assertThat(rejLoginRes.statusCode()).isEqualTo(403);
        assertThat(rejLoginRes.body()).contains("Your registration request was not approved.");

        HttpResponse<String> summaryRes = get("/api/admin/staff-requests/summary", adminToken);
        assertThat(summaryRes.statusCode()).isEqualTo(200);
        Map<String, Object> summaryMap = jsonParser.parseMap(summaryRes.body());
        assertThat(((Number) summaryMap.get("rejectedCount")).longValue()).isGreaterThanOrEqualTo(1L);
        assertThat(((Number) summaryMap.get("approvedCount")).longValue()).isGreaterThanOrEqualTo(1L);
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        HttpResponse<String> res = post("/api/auth/login",
                "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password), null);
        assertThat(res.statusCode()).isEqualTo(200);
        return (String) jsonParser.parseMap(res.body()).get("token");
    }

    private HttpResponse<String> get(String path, String token) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .GET();
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> post(String path, String json, String token) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json));
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> patch(String path, String json, String token) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .method("PATCH", HttpRequest.BodyPublishers.ofString(json));
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }
}
