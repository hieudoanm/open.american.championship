import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadText } from "../download";

describe("downloadText", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("creates a blob URL, clicks an anchor, and revokes the URL", () => {
    const createObjectURL = vi.fn<(blob: Blob) => string>(
      () => "blob:mock-url",
    );
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);

    downloadText("report.csv", "a,b\n1,2", "text/csv");

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(createObjectURL.mock.calls[0][0]).toBeInstanceOf(Blob);
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
  });
});
