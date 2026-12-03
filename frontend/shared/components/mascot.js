// <toon-cuppy> — Cuppy, the Toon Café coffee-cup mascot.
// Attributes: wave (adds a waving arm), band="pink|sky|lime|yellow|orange" (cup stripe color).
const BAND_COLORS = new Set(["pink", "sky", "lime", "yellow", "orange", "red", "blue", "purple"]);

const ARM = `
  <g class="cuppy-wave">
    <path class="cuppy-stroke" d="M30 88 Q10 84 12 62" fill="none" stroke-width="7"/>
    <circle class="cuppy-body cuppy-stroke" cx="12" cy="58" r="8" stroke-width="5"/>
  </g>`;

function template(wave) {
  return `
<svg class="cuppy" viewBox="0 0 150 160" aria-hidden="true" focusable="false">
  <g class="cuppy-steam" stroke-width="5">
    <path d="M56 40 q-9 -9 0 -17 q9 -9 0 -17"/>
    <path d="M75 37 q-9 -9 0 -17 q9 -9 0 -17"/>
    <path d="M94 40 q-9 -9 0 -17 q9 -9 0 -17"/>
  </g>
  <ellipse class="cuppy-ink" cx="56" cy="148" rx="13" ry="7"/>
  <ellipse class="cuppy-ink" cx="94" cy="148" rx="13" ry="7"/>
  <path class="cuppy-stroke" d="M118 68 Q144 64 140 90 Q136 112 112 108" fill="none" stroke-width="8"/>
  ${wave ? ARM : ""}
  <path class="cuppy-body cuppy-stroke" d="M27 50 H123 L115 128 Q113 143 98 143 H52 Q37 143 35 128 Z" stroke-width="5"/>
  <path class="cuppy-band cuppy-stroke" d="M32 102 H118 L116 120 H34 Z" stroke-width="4"/>
  <ellipse class="cuppy-body cuppy-stroke" cx="75" cy="50" rx="49" ry="10" stroke-width="5"/>
  <ellipse class="cuppy-coffee" cx="75" cy="51" rx="38" ry="5.5"/>
  <g class="cuppy-eyes">
    <ellipse class="cuppy-ink" cx="60" cy="74" rx="6.5" ry="9"/>
    <ellipse class="cuppy-ink" cx="90" cy="74" rx="6.5" ry="9"/>
    <circle class="cuppy-glint" cx="62.5" cy="70.5" r="2.4"/>
    <circle class="cuppy-glint" cx="92.5" cy="70.5" r="2.4"/>
  </g>
  <ellipse class="cuppy-cheek" cx="48" cy="88" rx="7" ry="4.5"/>
  <ellipse class="cuppy-cheek" cx="102" cy="88" rx="7" ry="4.5"/>
  <path class="cuppy-stroke" d="M65 86 Q75 97 85 86" fill="none" stroke-width="4.5"/>
</svg>`;
}

class ToonCuppy extends HTMLElement {
  connectedCallback() {
    if (this.dataset.rendered) return;
    this.dataset.rendered = "true";
    this.innerHTML = template(this.hasAttribute("wave"));
    const band = this.getAttribute("band");
    if (band && BAND_COLORS.has(band)) this.style.setProperty("--cuppy-band", `var(--${band})`);
  }
}

if (!customElements.get("toon-cuppy")) customElements.define("toon-cuppy", ToonCuppy);
