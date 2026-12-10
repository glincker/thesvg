import { isUnsafeHref, normalizeUrl } from "./href-safety";

export interface ValidationCheck {
  name: string;
  passed: boolean;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  checks: ValidationCheck[];
}

export const MAX_SVG_BYTES = 50 * 1024;

function hasMaliciousAttributes(doc: Document): {
  hasOnHandlers: boolean;
  hasUnsafeHref: boolean;
  hasForbiddenElement: boolean;
} {
  let hasOnHandlers = false;
  let hasUnsafeHref = false;
  let hasForbiddenElement = false;

  const allElements = doc.querySelectorAll("*");
  for (const el of Array.from(allElements)) {
    const tag = el.localName.toLowerCase();
    if (tag === "foreignobject") {
      hasForbiddenElement = true;
    }
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on")) {
        hasOnHandlers = true;
      }
      if (name === "href" || name.endsWith(":href")) {
        // Allowlist first (the original behaviour: anything else is rejected,
        // including blob:, file:, ftp: and bare relative paths), then the shared
        // unsafe-href check, which also rejects protocol-relative //host values
        // that a plain "/" prefix match would let through.
        const href = normalizeUrl(attr.value);
        const allowed =
          href === "" ||
          href.startsWith("#") ||
          (href.startsWith("/") && !href.startsWith("//")) ||
          href.startsWith("http://") ||
          href.startsWith("https://") ||
          href.startsWith("mailto:") ||
          (href.startsWith("data:image/") && !href.startsWith("data:image/svg+xml"));
        if (!allowed || isUnsafeHref(attr.value)) {
          hasUnsafeHref = true;
        }
        // <use> may only reference fragments inside the document
        if (tag === "use" && !normalizeUrl(attr.value).startsWith("#")) {
          hasUnsafeHref = true;
        }
      }
    }
  }

  return { hasOnHandlers, hasUnsafeHref, hasForbiddenElement };
}

export function validateSvg(content: string, fileSize: number): ValidationResult {
  const checks: ValidationCheck[] = [];

  // Check 1: File size
  const sizeKB = (fileSize / 1024).toFixed(1);
  const sizeOk = fileSize <= MAX_SVG_BYTES;
  checks.push({
    name: "File size",
    passed: sizeOk,
    message: sizeOk
      ? `${sizeKB}KB - within the 50KB limit`
      : `${sizeKB}KB - exceeds the 50KB limit`,
  });

  // Parse SVG with DOMParser (browser only)
  let doc: Document | null = null;
  let parseError = false;

  try {
    const parser = new DOMParser();
    doc = parser.parseFromString(content, "image/svg+xml");
    const errorNode = doc.querySelector("parsererror");
    // Well-formed XML with another root is not an icon.
    if (errorNode || doc.documentElement.localName !== "svg") {
      parseError = true;
    }
  } catch {
    parseError = true;
  }

  // Check 2: Valid SVG/XML
  checks.push({
    name: "Valid SVG markup",
    passed: !parseError && doc !== null,
    message:
      !parseError && doc !== null
        ? "Parses as valid SVG/XML"
        : "File is not valid SVG/XML",
  });

  if (parseError || !doc) {
    // Can't do further checks without a parsed doc
    return { valid: false, checks };
  }

  const svgEl = doc.documentElement;

  // Check 3: Has viewBox
  const hasViewBox =
    svgEl.hasAttribute("viewBox") || svgEl.hasAttribute("viewbox");
  checks.push({
    name: "viewBox attribute",
    passed: hasViewBox,
    message: hasViewBox
      ? `viewBox="${svgEl.getAttribute("viewBox") ?? svgEl.getAttribute("viewbox")}"`
      : "Missing viewBox attribute - icons must have a viewBox",
  });

  // Check 4: No embedded scripts
  const scriptTags = doc.querySelectorAll("script");
  const hasScripts = scriptTags.length > 0;

  const { hasOnHandlers, hasUnsafeHref, hasForbiddenElement } = hasMaliciousAttributes(doc);

  const scriptFree = !hasScripts && !hasOnHandlers && !hasUnsafeHref && !hasForbiddenElement;
  checks.push({
    name: "No embedded scripts",
    passed: scriptFree,
    message: scriptFree
      ? "No script tags, event handlers, or unsafe links found"
      : "Contains script tags, event handlers, foreignObject, or unsafe links - not allowed",
  });

  // Check 5: No embedded raster images (base64)
  const imageEls = doc.querySelectorAll("image");
  let hasBase64Images = false;
  imageEls.forEach((img) => {
    const href =
      img.getAttribute("href") ??
      img.getAttribute("xlink:href") ??
      "";
    if (href.startsWith("data:image")) {
      hasBase64Images = true;
    }
  });
  checks.push({
    name: "No embedded raster images",
    passed: !hasBase64Images,
    message: !hasBase64Images
      ? "No base64-encoded raster images found"
      : "Contains embedded raster images - use vector paths instead",
  });

  const valid = checks.every((c) => c.passed);
  return { valid, checks };
}
