import { describe, expect, it } from "vitest";
import { cleanModelDashes, countDashesOutsideVerbatim } from "../src/dashes";

const EM = "—";
const EN = "–";

describe("cleanModelDashes", () => {
  it("replaces an em dash between two words with a comma and space", () => {
    expect(
      cleanModelDashes(
        `We expect prices${EM}though not soon${EM}to fall.`,
        [],
      ),
    ).toBe("We expect prices, though not soon, to fall.");
  });

  it("replaces a spaced em dash or en dash with a comma and no double spaces", () => {
    expect(cleanModelDashes(`prices ${EM} though not soon ${EN} to fall`, [])).toBe(
      "prices, though not soon, to fall",
    );
    expect(cleanModelDashes(`prices  ${EM}  to fall`, [])).toBe("prices, to fall");
  });

  it("replaces a dash between digits with a hyphen", () => {
    expect(cleanModelDashes(`inflation of 5${EN}7 percent`, [])).toBe(
      "inflation of 5-7 percent",
    );
    expect(cleanModelDashes(`growth of 6${EM}7 percent`, [])).toBe(
      "growth of 6-7 percent",
    );
    expect(cleanModelDashes(`from 2 ${EN} 3 points`, [])).toBe("from 2-3 points");
  });

  it("keeps a quoted verbatim sentence with an em dash character for character", () => {
    const quote = `So${EM}and we think that those things are clearly temporary.`;
    const followUp = `On 2021-07-15 you said, '${quote}' Prices rose 5${EN}7 percent${EM}what changed?`;
    expect(cleanModelDashes(followUp, [quote])).toBe(
      `On 2021-07-15 you said, '${quote}' Prices rose 5-7 percent. What changed?`,
    );
  });

  it("ends the sentence and capitalises when the text after a dash starts a question", () => {
    expect(cleanModelDashes(`We are done${EM}how should we proceed?`, [])).toBe(
      "We are done. How should we proceed?",
    );
    expect(cleanModelDashes(`You said no ${EN} why was that?`, [])).toBe(
      "You said no. Why was that?",
    );
    expect(cleanModelDashes(`He left${EM}Do you know where?`, [])).toBe(
      "He left. Do you know where?",
    );
    expect(cleanModelDashes(`The test${EM}has it been met?`, [])).toBe(
      "The test. Has it been met?",
    );
    expect(cleanModelDashes(`It passed${EM}what changed in your assessment?`, [])).toBe(
      "It passed. What changed in your assessment?",
    );
    expect(cleanModelDashes(`It passed${EM}whatever happened next`, [])).toBe(
      "It passed, whatever happened next",
    );
  });

  it("keeps every occurrence of a verbatim quote and leaves text with no dashes alone", () => {
    const quote = `prices${EM}and wages`;
    const text = `You said "${quote}" and later "${quote}"${EM}why?`;
    expect(cleanModelDashes(text, [quote])).toBe(
      `You said "${quote}" and later "${quote}". Why?`,
    );
    expect(cleanModelDashes("No dashes here.", [quote])).toBe("No dashes here.");
  });

  it("leaves the quote unchanged when the dash sits inside an overlapping quote", () => {
    const long = `So${EM}and we think that those things are clearly temporary.`;
    const short = "clearly temporary";
    expect(cleanModelDashes(long, [short, long])).toBe(long);
  });

  it("counts dashes outside verbatim spans only", () => {
    const quote = `So${EM}and we think that those things are clearly temporary.`;
    const cleaned = cleanModelDashes(
      `On 2021-07-15 you said, '${quote}' Prices rose 5${EN}7 percent, what changed?`,
      [quote],
    );
    expect(cleaned).toBe(
      `On 2021-07-15 you said, '${quote}' Prices rose 5-7 percent, what changed?`,
    );
    expect(countDashesOutsideVerbatim(cleaned, [quote])).toBe(0);
    expect(countDashesOutsideVerbatim(`kept ${quote} outside${EM}here`, [quote])).toBe(1);
  });
});
