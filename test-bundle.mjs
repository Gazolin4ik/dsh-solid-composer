// Static harness for the client bundle: loads it the way the browser module
// loader does, then applies it against a fake DOM and context.
import fs from 'node:fs'
import path from 'node:path'

const loaded = []
const window = {
  __ModuleLoader__: {
    load({ id, factory }) {
      loaded.push({ id, factory })
    },
  },
}
globalThis.window = window

// --- minimal DOM -----------------------------------------------------------
const appended = []
const head = {
  children: appended,
  querySelector(selector) {
    const attr = /\[([^\]]+)\]/.exec(selector)
    return appended.find(node => node.attrs && Object.prototype.hasOwnProperty.call(node.attrs, attr[1])) || null
  },
  appendChild(node) {
    node.parentNode = head
    appended.push(node)
    return node
  },
}
globalThis.document = {
  head,
  documentElement: head,
  createElement(tag) {
    return {
      tag,
      attrs: {},
      textContent: '',
      parentNode: null,
      setAttribute(name, value) {
        this.attrs[name] = value
      },
      remove() {
        const index = appended.indexOf(this)
        if (index >= 0) appended.splice(index, 1)
        this.parentNode = null
      },
    }
  },
}

const file = path.resolve(process.argv[2])
const source = fs.readFileSync(file, 'utf8')
new Function('window', source)(window)
void globalThis

if (loaded.length !== 1) throw new Error('expected one module registration, got ' + loaded.length)
const { id, factory } = loaded[0]
if (id !== '@local/solid-composer') throw new Error('unexpected module id: ' + id)

const api = factory(name => {
  throw new Error('unexpected require: ' + name)
})

if (typeof api.apply !== 'function') throw new Error('apply is missing')
if (!Array.isArray(api.inject)) throw new Error('inject is missing')

const effects = []
const ctx = {
  effect(create, label) {
    effects.push({ dispose: create(), label })
  },
}

api.apply(ctx)
if (effects.length !== 1) throw new Error('expected one effect, got ' + effects.length)
if (appended.length !== 1) throw new Error('expected one injected style tag, got ' + appended.length)

const style = appended[0]
if (style.tag !== 'style') throw new Error('injected element is not a style tag')
if (!style.attrs['data-solid-composer']) throw new Error('style tag is not marked for idempotent reinjection')
if (!style.textContent.includes('[data-dsh-inputbar]')) throw new Error('stylesheet lost the composer selectors')
if (!style.textContent.includes('!important')) throw new Error('override must win the theme cascade')
// A dense tint of the sea-glass colour: must be substantially opaque.
if (!style.textContent.includes('color-mix(in srgb, var(--dsh-composer-glass) var(--dsh-composer-veil), transparent)')) {
  throw new Error('plate must mix the glass tint by the veil amount')
}
const veil = /--dsh-composer-veil:\s*(\d+)%/.exec(style.textContent)
if (!veil) throw new Error('veil amount is not declared')
const amount = Number(veil[1])
if (amount < 70) throw new Error('veil must be dense enough to hide text, got ' + amount + '%')
if (amount > 100) throw new Error('veil cannot exceed 100%, got ' + amount + '%')
// No band or extra pseudo element above the composer.
if (style.textContent.includes('[data-composer-seat]')) throw new Error('no extra band above the composer')
const blur = /--dsh-composer-blur:\s*(\d+)px/.exec(style.textContent)
if (!blur || Number(blur[1]) < 20) throw new Error('panel blur must be a real frost')
// Both composer surfaces (session slab and hero card) must be covered.
const surfaces = style.textContent.split('data-dsh-inputbar').length - 1
if (surfaces < 4) throw new Error('expected rules for both composer surfaces')

// A second apply must not duplicate the stylesheet.
api.apply({ effect: create => create() })
if (appended.length !== 1) throw new Error('stylesheet was injected twice')

// Disposal removes the stylesheet again (plugin switched off in the panel).
effects[0].dispose()
if (appended.length !== 0) throw new Error('stylesheet was not removed on dispose')

console.log('ok: single idempotent stylesheet, composer selectors, disposable')
