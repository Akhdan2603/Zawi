import { describe, expect, it } from "vitest";
import { RESEARCH_CONFIG } from "@/lib/config/research";

describe("Phase 1 Research Configuration", () => {
  it("disables Gemini fallback by default for student privacy", () => {
    expect(RESEARCH_CONFIG.chatbot.enableGeminiFallback).toBe(false);
  });

  it("sets default leaderboard to disabled", () => {
    expect(RESEARCH_CONFIG.gamification.leaderboardEnabledByDefault).toBe(false);
  });

  it("only allows PhET and YouTube domains for embeds", () => {
    expect(RESEARCH_CONFIG.learning.allowedEmbedDomains).toContain("phet.colorado.edu");
    expect(RESEARCH_CONFIG.learning.allowedEmbedDomains).toContain("www.youtube-nocookie.com");
    expect(RESEARCH_CONFIG.learning.allowedEmbedDomains).not.toContain("evil.example.com");
  });
});
