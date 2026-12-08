const tailwindcss = require("tailwindcss");
const autoprefixer = require("autoprefixer");

/**
 * Converts `rem` units to `px` exclusively for the Shadow DOM inspector stylesheet
 * so host page `html { font-size: ... }` rules never distort the inspector UI.
 */
const remToPxForInspector = () => ({
  postcssPlugin: "aidi-rem-to-px",
  Declaration(decl, { result }) {
    const rawFile = result?.opts?.from || "";
    const file = rawFile.split("?")[0].replace(/\\/g, "/");
    if (!file.endsWith("src/styles/inspector.css")) {
      return;
    }
    if (decl.value && decl.value.includes("rem")) {
      decl.value = decl.value.replace(/(-?\d*\.?\d+)rem\b/g, (_, num) => {
        const px = parseFloat(num) * 16;
        return `${Number.isInteger(px) ? px : Number(px.toFixed(3))}px`;
      });
    }
  }
});
remToPxForInspector.postcss = true;

module.exports = {
  plugins: [tailwindcss(), autoprefixer(), remToPxForInspector()]
};
