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
  it('contains no emoji', () => {
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u)
  })
  it('keeps uppercase for display type and brand statements, not interface labels', () => {
    expect(home).toMatch(/From Grassroots to Greatness[\s\S]{0,80}/)
    expect(home).toMatch(/text-transform:uppercase/)
    expect(home).not.toMatch(/<button[^>]*text-transform:uppercase/)
  })
})

describe('ShiftUp V7 phase 1.1: editorial and claims', () => {
  const site = read('site-content.ts')
  const pages = [home, homeV6, site, read('pricing.template.tsx'), read('scores.template.tsx')].join('\n')
  it('has no unverified Scores conversion claim on public pages', () => {
    expect(pages).not.toMatch(/500 Scores/)
    expect(pages).not.toMatch(/100 Scores = /)
  })
  it('has no fixed-duration check-in claim or age-banded Community claim', () => {
    expect(pages).not.toMatch(/ten second/i)
    expect(pages).not.toMatch(/age-banded/i)
  })
  it('uses corrected terminology', () => {
    expect(homeV6).toContain('Coach AI')
    expect(homeV6).not.toContain('Coach ai')
    expect(homeV6).toContain('Wicketkeeper')
    expect(homeV6).not.toMatch(/'Keeper'/)
    expect(homeV6).toContain('1 of 3 drills completed')
    expect(homeV6).not.toContain('High arm')
  })
  it('does not claim Coach AI is live and labels the conversation an illustration', () => {
    expect(all).not.toMatch(/Coach AI[^'"]{0,6}(LIVE|Live now)/)
    expect(homeV6).toContain('Illustration')
  })
  it('states the Community restriction conservatively', () => {
    expect(site).toContain('Adults only for now')
    expect(site).toMatch(/not (yet )?open to under-18s/i)
  })
  it('sets the approved homepage metadata', () => {
    const page = fs.readFileSync(path.resolve(__dirname, '../app/page.tsx'), 'utf8')
    expect(page).toContain('ShiftUp | Cricket Analysis, Coaching & Development')
  })
})

describe('ShiftUp V7 phase 1.2: colour composition and claims', () => {
  const roadmapSection = home.slice(home.indexOf('id="roadmap"'), home.indexOf('id="start"'))
  it('uses ivory for the roadmap and keeps forest off the homepage', () => {
    expect(roadmapSection).toContain('var(--surface-sport-light)')
    expect(home).not.toContain('var(--surface-sport-green)')
    expect(home).not.toContain('var(--su-forest)')
  })
  it('keeps navy for the final call to action and carbon for features', () => {
    const start = home.slice(home.indexOf('id="start"'), home.indexOf('id="start"') + 400)
    expect(start).toContain('background:var(--su-ink)')
    expect(home).toMatch(/id="features"[^>]*background:var\(--surface-sport-dark\)/)
  })
  it('uses sentence case for the mobile sticky call to action', () => {
    expect(home).not.toContain('[ START FREE ]')
    expect(home).toContain('Start for free')
  })
  it('words DBS, club pricing and earning amounts conservatively', () => {
    const logic = read('pages-logic.ts')
    expect(logic).not.toContain('before they appear in search')
    expect(logic).toContain('before they can take a booking')
    expect(read('scores.template.tsx')).toContain('Amounts shown are examples')
    expect(homeV6).not.toContain('£29.99')
  })
})
