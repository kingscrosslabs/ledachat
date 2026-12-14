import { afterEach, describe, expect, it, vi } from "vitest";

import { CrispChat } from "./crisp-chat";

afterEach(() => vi.unstubAllEnvs());

describe("CrispChat", () => {
  it("renders nothing without CRISP_WEBSITE_ID, so self-hosted installs never load it", () => {
    vi.stubEnv("CRISP_WEBSITE_ID", "");
    expect(CrispChat()).toBeNull();
  });

  it("ignores a value that isn't a Crisp website ID", () => {
    vi.stubEnv("CRISP_WEBSITE_ID", '"; alert(1); "');
    expect(CrispChat()).toBeNull();
  });

  it("loads Crisp with the configured ID", () => {
    vi.stubEnv("CRISP_WEBSITE_ID", "00000000-0000-4000-8000-000000000000");
    const element = CrispChat();
    expect(element).not.toBeNull();
    expect(String(element?.props.children)).toContain('"00000000-0000-4000-8000-000000000000"');
  });
});
