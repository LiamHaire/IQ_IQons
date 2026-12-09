// SVG source -> normalised node tree -> JSX. Dependency-free on purpose.
// Rules (see README "Drawing icons"): 256 grid, currentColor only, no gradients/masks/text/images.

export const WEIGHT_FILES = {
  outline: "regular",
  regular: "regular",
  thin: "thin",
  light: "light",
  bold: "bold",
  fill: "fill",
  duotone: "duotone",
};

const GRID = 256;
const SHAPES = new Set(["path", "circle", "rect", "ellipse", "line", "polygon", "polyline"]);
const ALLOWED = new Set([...SHAPES, "g"]);
const ROOT_PRESENTATION = new Set([
  "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit",
  "stroke-opacity", "fill-rule", "clip-rule", "opacity", "fill-opacity",
]);

export function toComponentName(id) {
  const base = id.replace(/-icon$/, "");
  return base.split("-").map((s) => s[0].toUpperCase() + s.slice(1)).join("") + "Icon";
}

function parseAttrs(str) {
  const attrs = {};
  for (const m of str.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attrs[m[1]] = m[2] ?? m[3];
  return attrs;
}

function parseTree(markup, errors) {
  const root = { tag: "#root", attrs: {}, children: [] };
  const stack = [root];
  const re = /<(\/?)([A-Za-z][\w:.-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>/g;
  for (const m of markup.matchAll(re)) {
    const [, closing, tag, rawAttrs, selfClosing] = m;
    if (closing) {
      const top = stack.pop();
      if (!top || top.tag !== tag) { errors.push(`malformed SVG: unexpected </${tag}>`); return root; }
    } else {
      const node = { tag, attrs: parseAttrs(rawAttrs), children: [] };
      stack[stack.length - 1].children.push(node);
      if (!selfClosing) stack.push(node);
    }
  }
  if (stack.length !== 1) errors.push("malformed SVG: unclosed tag");
  return root;
}

const near = (a, b) => Math.abs(parseFloat(a) - b) < 0.01;

export function parseIconSvg(source) {
  const errors = [];
  const warnings = [];
  const out = { nodes: [], errors, warnings, hasOpacity: false };

  const svg = source.match(/<svg\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*)<\/svg\s*>/i);
  if (!svg) { errors.push("no <svg> element found"); return out; }
  const rootAttrs = parseAttrs(svg[1]);

  let minX = 0, minY = 0, w, h;
  if (rootAttrs.viewBox) {
    [minX, minY, w, h] = rootAttrs.viewBox.trim().split(/[\s,]+/).map(Number);
  } else if (rootAttrs.width && rootAttrs.height) {
    w = parseFloat(rootAttrs.width);
    h = parseFloat(rootAttrs.height);
  }
  if (![minX, minY, w, h].every(Number.isFinite) || w <= 0 || h <= 0) { errors.push("missing or invalid viewBox"); return out; }
  if (Math.abs(w - h) > 0.01) { errors.push(`viewBox must be square (got ${w}x${h})`); return out; }

  const markup = svg[2]
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(title|desc|metadata)\b[\s\S]*?<\/\1\s*>/gi, "");
  const tree = parseTree(markup, errors);
  if (errors.length) return out;

  // Collect <defs><clipPath> so we can drop clips that just cover the whole canvas (Figma exports these).
  const clipPaths = new Map();
  const body = [];
  for (const node of tree.children) {
    if (node.tag === "defs") {
      for (const d of node.children) {
        if (d.tag === "clipPath" && d.attrs.id) clipPaths.set(d.attrs.id, d);
        else errors.push(`<defs> may only contain <clipPath> (found <${d.tag}>)`);
      }
    } else body.push(node);
  }

  const colours = new Set();
  const flags = { stroke: false, opacity: false, style: false };

  const clipCoversCanvas = (id) => {
    const cp = clipPaths.get(id);
    const r = cp && cp.children.length === 1 && cp.children[0].tag === "rect" ? cp.children[0].attrs : null;
    return !!r && near(r.x ?? 0, minX) && near(r.y ?? 0, minY) && near(r.width, w) && near(r.height, h);
  };

  // Returns an array: attribute-less <g> wrappers (e.g. a dropped clip-path) are flattened away.
  function normalise(node) {
    if (!ALLOWED.has(node.tag)) {
      errors.push(`<${node.tag}> is not supported (use paths, shapes and groups only; expand masks/text/images to outlines)`);
      return [];
    }
    const attrs = {};
    for (const [k, v] of Object.entries(node.attrs)) {
      if (k === "id" || k === "class" || k.startsWith("data-") || k.startsWith("xmlns") || k === "xml:space") continue;
      if (k === "style") { flags.style = true; continue; }
      if (k === "fill" || k === "stroke") {
        if (v === "none") attrs[k] = "none";
        else if (/^url\(/i.test(v)) errors.push(`${k}="${v}": gradients and patterns are not supported`);
        else if (v !== "currentColor") {
          colours.add(v.toLowerCase());
          if (k === "stroke") attrs.stroke = "currentColor";
        } else if (k === "stroke") attrs.stroke = "currentColor";
        if (k === "stroke" && attrs.stroke !== "none") flags.stroke = true;
        continue;
      }
      if (k === "clip-path") {
        const id = v.match(/^url\(#(.+)\)$/)?.[1];
        if (id && clipCoversCanvas(id)) continue;
        errors.push(`clip-path="${v}" is not supported (only a clip covering the whole canvas is dropped)`);
        continue;
      }
      if ((k === "opacity" || k === "fill-opacity") && parseFloat(v) < 1) flags.opacity = true;
      attrs[k] = v;
    }
    const children = node.children.flatMap(normalise);
    if (node.tag === "g") {
      if (!children.length) return [];
      if (!Object.keys(attrs).length) {
        if ("fill" in node.attrs) children.forEach((c) => { c.explicitFill = true; });
        return children;
      }
    }
    return [{ tag: node.tag, attrs, children, explicitFill: "fill" in node.attrs }];
  }

  let nodes = body.flatMap(normalise);
  if (errors.length) return out;
  if (!nodes.length) { errors.push("no drawable shapes found"); return out; }

  // Source root `fill="none"` means "shapes without their own fill are unfilled" (stroke-style exports).
  if (rootAttrs.fill === "none") {
    const unfill = (n, inherited) => {
      const covered = inherited || n.explicitFill;
      if (n.tag === "g") n.children.forEach((c) => unfill(c, covered));
      else if (!covered) n.attrs.fill = "none";
    };
    nodes.forEach((n) => unfill(n, false));
  }

  const wrapper = {};
  const k = parseFloat((GRID / w).toFixed(6));
  const transform = [k !== 1 ? `scale(${k})` : "", minX || minY ? `translate(${-minX} ${-minY})` : ""].filter(Boolean).join(" ");
  if (transform) wrapper.transform = transform;
  for (const [key, v] of Object.entries(rootAttrs)) {
    if (!ROOT_PRESENTATION.has(key)) continue;
    wrapper[key] = key === "stroke" && v !== "none" ? "currentColor" : v;
    if (key === "stroke" && v !== "none") flags.stroke = true;
    if ((key === "opacity" || key === "fill-opacity") && parseFloat(v) < 1) flags.opacity = true;
  }
  if (Object.keys(wrapper).length) nodes = [{ tag: "g", attrs: wrapper, children: nodes }];

  if (colours.size > 1) warnings.push(`uses ${colours.size} different colours (${[...colours].join(", ")}); all render as currentColor`);
  if (flags.stroke) warnings.push("uses strokes; convert to outlines so every weight scales cleanly (spec: outlined shapes, not strokes)");
  if (flags.style) warnings.push("inline style attributes were dropped; use presentation attributes");
  if (k !== 1) warnings.push(`viewBox is ${w}x${h}, wrapped in scale(${k}); export on the 256 grid for leaner output`);

  out.nodes = nodes;
  out.hasOpacity = flags.opacity;
  return out;
}

const camel = (k) => (k.startsWith("data-") || k.startsWith("aria-") ? k : k.replace(/-([a-z])/g, (_, c) => c.toUpperCase()));

export function serializeNodes(nodes, depth = 0) {
  const pad = "  ".repeat(depth);
  return nodes
    .map((n) => {
      const attrs = Object.entries(n.attrs).map(([k, v]) => ` ${camel(k)}="${v}"`).join("");
      if (!n.children.length) return `${pad}<${n.tag}${attrs} />`;
      return `${pad}<${n.tag}${attrs}>\n${serializeNodes(n.children, depth + 1)}\n${pad}</${n.tag}>`;
    })
    .join("\n");
}
