/** Minimal DOM stand-in so the card module can load under Node. */
if (typeof globalThis.HTMLElement === "undefined") {
  globalThis.HTMLElement = class HTMLElement {
    constructor() {
      this.attributes = new Map();
    }

    attachShadow() {
      this.shadowRoot = { innerHTML: "" };
      return this.shadowRoot;
    }

    setAttribute(name, value) {
      this.attributes.set(name, String(value));
    }

    getAttribute(name) {
      return this.attributes.has(name) ? this.attributes.get(name) : null;
    }
  };
}

if (typeof globalThis.customElements === "undefined") {
  const registry = new Map();
  globalThis.customElements = {
    define(name, cls) {
      registry.set(name, cls);
    },
    get(name) {
      return registry.get(name);
    },
  };
}

if (typeof globalThis.window === "undefined") {
  globalThis.window = globalThis;
}
