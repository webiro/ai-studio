const characterMap: Record<string, string> = {
  ي: "ی",
  ى: "ی",
  ئ: "ی",
  ك: "ک",
  ۀ: "ه",
  ة: "ه",
  أ: "ا",
  إ: "ا",
  ؤ: "و",
}

const persianDigits = "۰۱۲۳۴۵۶۷۸۹"
const arabicDigits = "٠١٢٣٤٥٦٧٨٩"

export function normalizeUnicodeText(
  value: string,
  options: { preserveWhitespace?: boolean } = {},
) {
  const preserveWhitespace = options.preserveWhitespace ?? false
  let normalized = value.normalize("NFC").replace(/^\uFEFF/, "")

  normalized = Array.from(normalized)
    .map((character) => {
      const mapped = characterMap[character]
      if (mapped) {
        return mapped
      }

      const persianIndex = persianDigits.indexOf(character)
      if (persianIndex >= 0) {
        return String(persianIndex)
      }

      const arabicIndex = arabicDigits.indexOf(character)
      if (arabicIndex >= 0) {
        return String(arabicIndex)
      }

      if (character === "\u0640") {
        return ""
      }

      if (
        !preserveWhitespace &&
        (character === "\u00A0" ||
          character === "\u2007" ||
          character === "\u202F" ||
          character === "\t")
      ) {
        return " "
      }

      return character
    })
    .join("")

  normalized = normalized
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200E\u200F]/g, "")
    .replace(/ *\u200C */g, "\u200C")
    .replace(/\u200C{2,}/g, "\u200C")

  if (preserveWhitespace) {
    return normalized.replace(/^\n+|\n+$/g, "")
  }

  return normalized
    .split("\n")
    .map((line) => line.replace(/[ \f\v]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export function normalizationMetadata() {
  return {
    unicode: "NFC",
    persianCharacters: true,
    digits: "ascii",
    whitespace: "collapsed",
    preformattedWhitespacePreserved: true,
    rawTextPreserved: true,
  }
}
