type Child = Node | string | number | null | undefined | false;
type Attrs = Record<string, unknown>;

/** Crea un elemento con atributos, eventos (onclick…), html y dataset. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Attrs | null, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'html') el.innerHTML = String(v);
      else if (k === 'class') el.className = String(v);
      else if (k === 'style' && typeof v === 'object') {
        // setProperty admite variables CSS (--team…), que Object.assign ignora.
        for (const [prop, val] of Object.entries(v as Record<string, string>)) {
          if (val === undefined || val === null) continue;
          if (prop.startsWith('--')) el.style.setProperty(prop, String(val));
          else (el.style as unknown as Record<string, string>)[prop] = String(val);
        }
      }
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(typeof c === 'number' ? String(c) : c);
  }
  return el;
}

export const svgEl = (markup: string): HTMLElement => {
  const span = document.createElement('span');
  span.className = 'svgwrap';
  span.innerHTML = markup;
  return span;
};

/** Envoltorio con tamaño (clase .tk) para fichas e iconos SVG. */
export const tk = (markup: string, cls = 'tk'): HTMLElement => {
  const span = document.createElement('span');
  span.className = cls;
  span.innerHTML = markup;
  return span;
};

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** ¿Han pasado menos de `ms` desde `t`? Para que un doble toque nervioso no cuente como un segundo toque deliberado. */
export const tooSoon = (t: number, ms = 450): boolean => performance.now() - t < ms;

export function clear(el: Element): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export const pct = (v: number) => `${Math.round(v * 100)} %`;
