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

describe('ShiftUp V7 phase 1 closure: landmarks, tab keys and sticky call to action', () => {
  const count = (s: string, t: string) => s.split(t).length - 1
  it('gives each public template exactly one main landmark', () => {
    for (const f of ['home', 'subpage', 'scores', 'safeguarding', 'pricing', 'faq']) {
      expect(count(read(`${f}.template.tsx`), '<main')).toBe(1)
      expect(count(read(`${f}.template.tsx`), '</main>')).toBe(1)
    }
  })
  it('keeps the homepage main between the nav and the footer', () => {
    const nav = home.indexOf('<C.SiteNav'), open = home.indexOf('<main id="main">'), close = home.indexOf('</main>'), foot = home.indexOf('<C.SiteFooter')
    expect(nav).toBeLessThan(open)
    expect(open).toBeLessThan(close)
    expect(close).toBeLessThan(foot)
  })
  it('wires arrow-key handling and roving tabindex on every tablist', () => {
    for (const f of ['home', 'subpage', 'scores', 'pricing']) {
      const src = read(`${f}.template.tsx`)
      expect(count(src, 'role="tablist"')).toBe(count(src, 'onKeyDown={tabKeys}'))
      expect(count(src, 'role="tab"')).toBe(count(src, 'tabIndex={rov('))
    }
    expect(home).toContain('aria-orientation="vertical"')
  })
  it('hides the sticky call to action over the final CTA and footer, with a safe-area offset', () => {
    const motion = read('motion.ts')
    expect(motion).toContain('!ctaHide')
    expect(motion).toContain("io.observe(el)")
    expect(motion).toContain("'#start', 'footer'")
    expect(home).toContain('env(safe-area-inset-bottom)')
  })
})

describe('tab key navigation', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { nextTabIndex, rov } = require('../components/v6/tab-keys')
  it('moves horizontally with left and right and wraps', () => {
    expect(nextTabIndex('ArrowRight', 0, 3, false)).toBe(1)
    expect(nextTabIndex('ArrowRight', 2, 3, false)).toBe(0)
    expect(nextTabIndex('ArrowLeft', 0, 3, false)).toBe(2)
  })
  it('moves vertically with up and down when the list is vertical', () => {
    expect(nextTabIndex('ArrowDown', 0, 4, true)).toBe(1)
    expect(nextTabIndex('ArrowUp', 0, 4, true)).toBe(3)
    expect(nextTabIndex('ArrowRight', 0, 4, true)).toBeNull()
  })
  it('supports Home and End and ignores other keys', () => {
    expect(nextTabIndex('Home', 2, 4, false)).toBe(0)
    expect(nextTabIndex('End', 0, 4, false)).toBe(3)
    expect(nextTabIndex('a', 1, 4, false)).toBeNull()
    expect(nextTabIndex('ArrowRight', -1, 4, false)).toBeNull()
  })
  it('keeps only the selected tab in the tab sequence', () => {
    expect(rov(true)).toBe(0)
    expect(rov(false)).toBe(-1)
  })
})
