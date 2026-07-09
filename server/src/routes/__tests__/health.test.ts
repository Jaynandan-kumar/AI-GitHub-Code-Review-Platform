import request from "supertest";
import app from "../../app";

describe("Health Check API", () => {
  it("should return API Healthy message on GET /api/health", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toEqual(200);
    expect(res.body).toEqual({
      success: true,
      message: "API Healthy ✅",
    });
  });

  it("should return diagnostic metrics on GET /api/health/metrics", async () => {
    const res = await request(app).get("/api/health/metrics");
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("uptimeSeconds");
    expect(res.body.data.system).toHaveProperty("platform");
  });
});
