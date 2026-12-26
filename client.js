window.__ModuleLoader__.load({
  id: '@local/solid-composer',
  factory() {
    const ATTR = 'data-solid-composer'

    /*
     * Matte plate for the Seaglass composer: the field must not be see-through
     * (transcript text kept reading behind it) and the tone must stay the
     * ambient sea-glass green, not a neutral grey.
     *
     * Measured on the live app:
     *   session (non-hero) → the [data-dsh-inputbar] slab owns the fill
     *   start screen (hero) → the [data-composer-card] owns it
     *   skin recipe: `50% x --dsh-aqua-frost` (7% here) + blur(20px) + border
     * The 7% is nearly clear, and the composer seat is transparent and sticky,
     * so the transcript reads through the field.
     *
     * The plate is a dense mix of the wallpaper's own colour — sampled from the
     * ring around the composer on this profile (average rgb(10 63 61), hue
     * 179°, lightness 14.5%, saturation 71%) — so at 88% it reads as a deeper
     * sheet of the same wallpaper instead of a foreign grey slab, while no
     * glyph survives it. The theme's blur, border, inner highlight and shadow
     * are untouched, and no band or extra element is added above the composer.
     *
     * Knobs: --dsh-composer-veil (density), --dsh-composer-glass (tint),
     * --dsh-composer-blur (backdrop frost under the plate).
     */
    const CSS = `
html[data-dsh-aqua][data-dsh-float] {
  --dsh-composer-veil: 88%;
  --dsh-composer-glass: rgb(228 243 240);
  --dsh-composer-blur: 40px;
}
html[data-dsh-aqua][data-dsh-float] body[data-ds-dark-theme] {
  /* Sampled from the wallpaper ring around the composer on this profile:
     average rgb(10 63 61), hue 179°, lightness 14.5%, saturation 71%. */
  --dsh-composer-glass: rgb(10 63 61);
}
html[data-dsh-aqua][data-dsh-float] [data-dsh-inputbar]:not([class*='hero']) {
  background-color: color-mix(in srgb, var(--dsh-composer-glass) var(--dsh-composer-veil), transparent) !important;
}
html[data-dsh-aqua][data-dsh-float] [data-dsh-inputbar]:not([class*='hero'])::before {
  backdrop-filter: blur(var(--dsh-composer-blur)) !important;
}
html[data-dsh-aqua][data-dsh-float] [data-dsh-inputbar][class*='hero'] [data-composer-card] {
  background-color: color-mix(in srgb, var(--dsh-composer-glass) var(--dsh-composer-veil), transparent) !important;
}
html[data-dsh-aqua][data-dsh-float] [data-dsh-inputbar][class*='hero'] [data-composer-card]::before {
  backdrop-filter: blur(var(--dsh-composer-blur)) !important;
}
`.trim()

    function install() {
      if (typeof document === 'undefined') return () => {}
      const head = document.head || document.documentElement
      if (!head) return () => {}
      let tag = head.querySelector('style[' + ATTR + ']')
      if (tag === null) {
        tag = document.createElement('style')
        tag.setAttribute(ATTR, 'styles')
        tag.textContent = CSS
        head.appendChild(tag)
      }
      return () => {
        if (typeof tag.remove === 'function') tag.remove()
        else if (tag.parentNode) tag.parentNode.removeChild(tag)
      }
    }

    function apply(ctx) {
      if (ctx && typeof ctx.effect === 'function') {
        ctx.effect(() => install(), 'solid composer: matte sea-glass plate')
      } else {
        install()
      }
    }

    return { inject: [], apply }
  },
})
