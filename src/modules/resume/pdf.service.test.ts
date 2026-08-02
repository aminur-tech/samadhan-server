import { describe, expect, it } from "vitest";
import { detectCompilerMissingError, getLatexCompilerInstallHint } from "./pdf.service";

describe("latex compiler diagnostics", () => {
  it("detects missing compiler errors from common runtime failures", () => {
    expect(detectCompilerMissingError(new Error("spawn pdflatex ENOENT"))).toBe(true);
    expect(detectCompilerMissingError(new Error("The system cannot find the file specified"))).toBe(true);
    expect(detectCompilerMissingError(new Error("tectonic: command not found"))).toBe(true);
    expect(detectCompilerMissingError(new Error("LaTeX syntax error"))).toBe(false);
  });

  it("provides a concrete installation hint for missing compilers", () => {
    const hint = getLatexCompilerInstallHint("pdflatex");
    expect(hint).toContain("TeX Live");
    expect(hint).toContain("pdflatex");
  });
});
