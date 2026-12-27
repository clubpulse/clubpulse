import fs from 'fs'
import path from 'path'

const root = path.resolve(__dirname, '../components/v6')
const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8')
const home = read('home.template.tsx')
const homeV6 = read('HomeV6.tsx')
const nav = read('V6Nav.tsx')
const footer = read('V6Footer.tsx')
const css = read('v6.css')
const all = [home, homeV6, nav, footer].join('\n')

describe('ShiftUp V7 phase 1: tokens', () => {
  it('adds the supporting surfaces without replacing navy', () => {
    expect(css).toMatch(/--su-carbon:#101211/i)
    expect(css).toMatch(/--su-ivory:#F5F4EF/i)
    expect(css).toMatch(/--su-forest:#10251E/i)
    expect(css).toMatch(/--su-graphite:#252925/i)
    expect(css).toMatch(/--su-ink:#0A1024/i)
    expect(css).toMatch(/--surface-sport-dark:/)
    expect(css).toMatch(/--surface-sport-light:/)
    expect(css).toMatch(/--surface-sport-green:/)
  })
  it('defines every surface token the home template references', () => {
    for (const m of home.matchAll(/var\((--su-[a-z]+|--surface-sport-[a-z]+)\)/g)) {
      expect(css).toContain(`${m[1]}:`)
    }
  })
})

describe('ShiftUp V7 phase 1: copy', () => {
  it('uses the approved navigation labels and keeps routes', () => {
    expect(nav).toContain("Explore")
    expect(nav).toContain("Who it\\'s for")
    expect(footer).toMatch(/Who it\\?'s for/)
    for (const route of ['PAGE.analysis', 'PAGE.academy', 'PAGE.wellness', 'PAGE.community']) {
      expect(nav).toContain(route)
    }
  })
  it('uses the approved hero, how-it-works and final CTA copy', () => {
    expect(home).toContain('Built for every level of cricket.')
    expect(home).toContain('Start for free')
    expect(home).toContain('Explore ShiftUp')
    expect(home).toContain('Make your net sessions more productive.')
    expect(home).toContain("ShiftUp today and what")
    expect(homeV6).toMatch(/title:\s*'Record'/)
    expect(homeV6).toMatch(/title:\s*'Review'/)
  })
  it('removes retired phrases', () => {
    for (const banned of [
      'Unlock your potential', 'Elevate your game', 'Seamless experience',
      'Every athlete has a journey', 'One clear fix', 'Work the fix',
      'Cricket people', 'Ten second', 'age-banded',
    ]) {
      expect(all).not.toContain(banned)
    }
  })
  it('keeps the brand line and the animation hooks', () => {
    expect(home).toContain('From Grassroots to Greatness')
    for (const hook of ['data-a-h', 'data-a-t', 'data-a-p', 'data-hscroll', 'data-pillar-card', 'data-roadmap']) {
      expect(home).toContain(hook)
    }
  })
  it('contains no emoji and no uppercase text transform on the home page', () => {
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u)
    expect(home).not.toContain('text-transform:uppercase')
  })
})
