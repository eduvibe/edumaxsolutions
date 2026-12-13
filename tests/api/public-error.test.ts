import { afterEach, describe, expect, it, vi } from "vitest";
import { publicServiceError } from "@/app/api/_lib/publicError";

describe("publicServiceError", () => {
  afterEach(() => vi.restoreAllMocks());

  it("maps common database constraints to safe messages", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    expect(publicServiceError({ code: "23505", message: "private table detail" }, "test"))
      .toBe("A record with these details already exists.");
    expect(publicServiceError({ code: "23503", message: "private table detail" }, "test"))
      .toBe("This record is linked to other data and cannot be changed or removed.");
  });

  it("does not return backend messages for unknown errors", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    expect(publicServiceError({ code: "PGRST999", message: "private backend detail" }, "test"))
      .toBe("The request could not be completed. Please try again.");
  });
});
