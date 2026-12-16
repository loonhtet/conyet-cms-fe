import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";

const notifications = {
  add: mock(() => crypto.randomUUID()),
  update: mock(() => {}),
  close: mock(() => {}),
};
mock.module("../src/lib/toast", () => ({ toast: notifications }));
const { api, ApiError, FALLBACK_ERROR_MESSAGE } = await import("../src/lib/api");
const originalFetch = globalThis.fetch;
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;
let fetchMock;

function respond(payload, status = 200) {
  fetchMock.mockResolvedValue(Response.json(payload, { status }));
}

beforeEach(() => {
  mock.clearAllMocks();
  Object.defineProperty(globalThis, "window", { configurable: true, value: {} });
  delete process.env.NEXT_PUBLIC_API_URL;
  fetchMock = mock();
  globalThis.fetch = fetchMock;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
  else delete globalThis.window;
  if (originalApiUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
  else process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
});

describe("API notifications", () => {
  test("a write replaces its persistent loader with the backend success message", async () => {
    respond({ success: true, message: "Product saved", data: { id: 7 } });
    const result = await api.post("/products", { name: "Example" });
    expect(result.data.id).toBe(7);
    expect(notifications.add).toHaveBeenCalledWith(expect.objectContaining({ type: "loading", timeout: 0 }));
    const id = notifications.add.mock.results[0].value;
    expect(notifications.update).toHaveBeenCalledWith(id, expect.objectContaining({ type: "success", title: "Product saved", timeout: 4000 }));
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/products");
    expect(options.body).toBe('{"name":"Example"}');
    expect(options.headers.get("Content-Type")).toBe("application/json");
  });

  test.each([200, 422])("success:false rejects and shows the backend message even with HTTP %i", async (status) => {
    respond({ success: false, message: "Product name already exists", error: "DUPLICATE", details: { field: "name" } }, status);
    await expect(api.post("/products", {})).rejects.toMatchObject({ name: "ApiError", message: "Product name already exists", status, code: "DUPLICATE", details: { field: "name" } });
    expect(notifications.update).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ type: "error", title: "Product name already exists" }));
  });

  test.each([undefined, "", "   ", 123, { unsafe: true }])("missing or unusable failure messages use the single fallback (%p)", async (message) => {
    respond({ success: false, message }, 500);
    await expect(api.delete("/products/7")).rejects.toThrow(FALLBACK_ERROR_MESSAGE);
    expect(notifications.update).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ title: FALLBACK_ERROR_MESSAGE, type: "error" }));
  });

  test("network failures do not expose transport errors", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch internal-host"));
    await expect(api.patch("/products/7", {})).rejects.toBeInstanceOf(ApiError);
    expect(notifications.update).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ title: FALLBACK_ERROR_MESSAGE }));
  });

  test.each([200, 502])("non-JSON responses use the fallback (HTTP %i)", async (status) => {
    fetchMock.mockResolvedValue(new Response("<html>Gateway</html>", { status }));
    await expect(api.post("/products", {})).rejects.toThrow(FALLBACK_ERROR_MESSAGE);
  });

  test("HTTP failure wins over an inconsistent success flag", async () => {
    respond({ success: true, message: "Access denied" }, 403);
    await expect(api.post("/products", {})).rejects.toThrow("Access denied");
    expect(notifications.update.mock.calls[0][1].type).toBe("error");
  });

  test("successful responses without a message dismiss the loader", async () => {
    respond({ success: true, data: {} });
    await api.put("/products/7", {});
    expect(notifications.close).toHaveBeenCalledWith(notifications.add.mock.results[0].value);
    expect(notifications.update).not.toHaveBeenCalled();
  });

  test("204 responses dismiss the loader", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await api.delete("/products/7");
    expect(notifications.close).toHaveBeenCalledTimes(1);
  });

  test("GET stays silent by default, with an explicit opt-in", async () => {
    respond({ success: true, message: "Loaded", data: [] });
    await api.get("/products");
    expect(notifications.add).not.toHaveBeenCalled();
    respond({ success: true, message: "Loaded", data: [] });
    await api.get("/products", { toast: true });
    expect(notifications.add).toHaveBeenCalledTimes(1);
  });

  test("write opt-out suppresses both loading and failure notifications", async () => {
    respond({ success: false, message: "Invalid product" }, 400);
    await expect(api.post("/products", {}, { toast: false })).rejects.toThrow("Invalid product");
    expect(notifications.add).not.toHaveBeenCalled();
    expect(notifications.update).not.toHaveBeenCalled();
  });

  test("intentional abort closes the loader without an error notification", async () => {
    const controller = new AbortController();
    const aborted = new DOMException("Aborted", "AbortError");
    fetchMock.mockImplementation(() => {
      controller.abort();
      return Promise.reject(aborted);
    });
    await expect(api.post("/products", {}, { signal: controller.signal })).rejects.toBe(aborted);
    expect(notifications.close).toHaveBeenCalledTimes(1);
    expect(notifications.update).not.toHaveBeenCalled();
  });

  test("concurrent requests update their own loader when completed out of order", async () => {
    let finishFirst;
    fetchMock.mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve; }));
    fetchMock.mockResolvedValueOnce(Response.json({ success: true, message: "Second saved" }));
    const first = api.post("/products", { name: "First" });
    const firstId = notifications.add.mock.results[0].value;
    await api.post("/products", { name: "Second" });
    const secondId = notifications.add.mock.results[1].value;
    finishFirst(Response.json({ success: true, message: "First saved" }));
    await first;
    expect(firstId).not.toBe(secondId);
    expect(notifications.update.mock.calls.map(([id, options]) => [id, options.title])).toEqual([
      [secondId, "Second saved"], [firstId, "First saved"],
    ]);
  });

  test("FormData keeps its browser-generated multipart content type", async () => {
    respond({ success: true });
    const body = new FormData();
    body.set("image", new Blob(["image"]), "image.png");
    await api.post("/uploads", body);
    const options = fetchMock.mock.calls[0][1];
    expect(options.body).toBe(body);
    expect(options.headers.has("Content-Type")).toBe(false);
  });

  test("base URL and request options are forwarded", async () => {
    process.env.NEXT_PUBLIC_API_URL = "https://api.example.test/";
    respond({ success: true });
    await api.post("/products", {}, { credentials: "include", headers: { "X-Request-ID": "test" }, toastId: "save-product" });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.example.test/products");
    expect(options.credentials).toBe("include");
    expect(options.headers.get("X-Request-ID")).toBe("test");
    expect(notifications.add.mock.calls[0][0].id).toBe("save-product");
  });

  test("server requests never enqueue browser notifications", async () => {
    delete globalThis.window;
    respond({ success: true, message: "Saved" });
    await api.post("/products", {}, { toast: true });
    expect(notifications.add).not.toHaveBeenCalled();
  });
});
