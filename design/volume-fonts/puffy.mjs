// SVG-фильтр «надутая мягкая буква» для векторного шрифта: тон заливкой, объём — освещение по размытой маске буквы, мягкая тень.
// id = `${prefix}${t}`; size — кегль, от него радиусы (буква любого кегля выглядит одинаково объёмной)
export const TONES = ["#CF6A90", "#4A8FCB", "#9873C6", "#A0648F", "#9A3A62", "#2F68A3", "#5B3C8C"];
const DEEP = "#2B1838";
export const puffyFilters = (prefix, size, o = {}) => {
  const b = (o.blur ?? 0.045) * size, ss = o.scale ?? 5, el = o.el ?? 58, k = 1 / Math.sin((el * Math.PI) / 180);
  return TONES.map((c, t) => `<filter id="${prefix}${t}" x="-8%" y="-20%" width="116%" height="150%" color-interpolation-filters="sRGB">
  <feFlood flood-color="${c}"/><feComposite in2="SourceAlpha" operator="in" result="base"/>
  <feGaussianBlur in="SourceAlpha" stdDeviation="${b.toFixed(2)}" result="h"/>
  <feDiffuseLighting in="h" surfaceScale="${ss}" diffuseConstant="${k.toFixed(3)}" lighting-color="#fff" result="dif"><feDistantLight azimuth="250" elevation="${el}"/></feDiffuseLighting>
  <feComposite in="base" in2="dif" operator="arithmetic" k1="1" result="shaded"/>
  <feSpecularLighting in="h" surfaceScale="${ss}" specularConstant="${o.spec ?? 0.55}" specularExponent="${o.exp ?? 14}" lighting-color="#fff" result="sp"><feDistantLight azimuth="250" elevation="${el - 8}"/></feSpecularLighting>
  <feComposite in="sp" in2="SourceAlpha" operator="in" result="spIn"/>
  <feComposite in="shaded" in2="spIn" operator="arithmetic" k2="1" k3="${o.gloss ?? 0.5}" result="lit0"/>
  <feComposite in="lit0" in2="SourceAlpha" operator="in" result="lit"/>
  <feGaussianBlur in="SourceAlpha" stdDeviation="${(0.035 * size).toFixed(2)}"/><feOffset dy="${(0.03 * size).toFixed(2)}" result="sb"/>
  <feFlood flood-color="${DEEP}" flood-opacity="0.16"/><feComposite in2="sb" operator="in" result="shadow"/>
  <feMerge><feMergeNode in="shadow"/><feMergeNode in="lit"/></feMerge></filter>`).join("");
};
// буквы по очереди 4 тонами сайта (пробелы не считаются), или одним тоном
export const toned = (s, prefix, tone) => { let n = 0; return s.split(" ").map((w) => `<span class="w">${Array.from(w).map((ch) => `<span style="filter:url(#${prefix}${tone ?? n++ % 4})">${ch}</span>`).join("")}</span>`).join(" "); };
