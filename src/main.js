import './style.css'
import AOS from 'aos'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  BriefcaseBusiness,
  ExternalLink,
  FileText,
  GraduationCap,
  HeartHandshake,
  Languages,
  Mail,
  Moon,
  Palette,
  Printer,
  Sun,
  UserRound,
  Wrench,
  createIcons,
} from 'lucide'

gsap.registerPlugin(ScrollTrigger)

const dataElement = document.querySelector('#cv-data')
const app = document.querySelector('#app')

if (!(dataElement instanceof HTMLScriptElement) || !app) {
  throw new Error('Les données du CV ou le conteneur de page sont introuvables.')
}

const cv = JSON.parse(dataElement.textContent)
const LANGUAGE_STORAGE_KEY = 'estefania-cv-language-v1'
const THEME_STORAGE_KEY = 'estefania-cv-theme-v1'
const LANGUAGES = ['fr', 'es', 'en']
const DEFAULT_UI = {
  skipToContent: 'Aller au contenu',
  navigation: 'Navigation principale',
  print: 'Imprimer / PDF',
  emailLink: 'Écrire un e-mail',
  linkedinLabel: 'Mon profil LinkedIn',
  githubLabel: 'GitHub',
  legalLabel: 'Mentions légales',
  emailLabel: 'E-mail professionnel',
  locationLabel: 'Localisation',
  present: "Aujourd'hui",
  discover: 'Découvrir mon parcours',
  searchLabel: 'Recherche de stage',
  languageSelector: 'Choisir la langue du CV',
  languageFrench: 'Français',
  languageSpanish: 'Espagnol',
  languageEnglish: 'Anglais',
  themeToLight: 'Activer le mode jour',
  themeToDark: 'Activer le mode nuit',
}
const professionalEmail = cv.profile.professionalEmail?.trim() ?? ''
const nameParts = cv.profile.name.trim().split(/\s+/).filter(Boolean)
const firstName = nameParts.shift() ?? ''
const familyName = nameParts.join(' ')
const university = cv.education.find(({ degree = '' }) => /master/i.test(degree))?.institution ?? ''
const sectionIconNames = {
  profile: 'user-round',
  experience: 'briefcase-business',
  education: 'graduation-cap',
  skills: 'wrench',
  languages: 'languages',
  projects: 'file-text',
  volunteering: 'heart-handshake',
  interests: 'palette',
  contact: 'mail',
}

function readPreference(key, allowedValues) {
  try {
    const value = localStorage.getItem(key)
    return allowedValues.includes(value) ? value : null
  } catch {
    return null
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    return
  }
}

function mergeLocalized(base, translation) {
  if (typeof base === 'string') {
    return typeof translation === 'string' && translation.trim() ? translation : base
  }
  if (Array.isArray(base)) {
    return base.map((value, index) => mergeLocalized(value, Array.isArray(translation) ? translation[index] : undefined))
  }
  if (base && typeof base === 'object') {
    const translatedObject = translation && typeof translation === 'object' && !Array.isArray(translation)
      ? translation
      : {}
    return Object.fromEntries(
      Object.entries(base).map(([key, value]) => [key, mergeLocalized(value, translatedObject[key])]),
    )
  }
  return base
}

function localizedData(language) {
  const translation = language === 'fr' ? undefined : cv.translations?.[language]
  const localized = mergeLocalized(cv, translation)
  localized.ui = { ...DEFAULT_UI, ...localized.ui }
  return localized
}

let activeLanguage = readPreference(LANGUAGE_STORAGE_KEY, LANGUAGES) ?? 'fr'
let activeTheme = document.documentElement.dataset.theme
  || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
let currentCv = localizedData(activeLanguage)
let profile = currentCv.profile
let ui = currentCv.ui
let pageAnimationsReady = false

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

function i18nAttributes(path, attribute = '') {
  const attributeName = attribute ? ` data-i18n-attribute="${attribute}"` : ''
  return `data-i18n-path="${escapeHtml(JSON.stringify(path))}"${attributeName}`
}

function renderList(items = [], path = []) {
  if (!items.length) return ''

  return `  <ul class="detail-list grid gap-2">${items.map((item, index) => `<li ${i18nAttributes(path.concat(index))}>${escapeHtml(item)}</li>`).join('')}</ul>`
}

function renderPeriod(period, path) {
  return period
    ? `<p class="card-period" ${i18nAttributes(path)}>${escapeHtml(period)}</p>`
    : ''
}

function renderExperience(item, index) {
  const role = `<span ${i18nAttributes(['experience', index, 'role'])}>${escapeHtml(item.role)}</span>`
  const organization = item.organization ? ` · ${escapeHtml(item.organization)}` : ''
  const context = item.context
    ? `<span class="context-label" ${i18nAttributes(['experience', index, 'context'])}>${escapeHtml(item.context)}</span>`
    : ''
  const location = item.location
    ? `<p class="card-location" ${i18nAttributes(['experience', index, 'location'])}>${escapeHtml(item.location)}</p>`
    : ''

  return `
    <article class="timeline-card ${item.featured ? 'timeline-card-featured' : 'timeline-card-compact'}" data-aos="fade-up">
      <div class="card-heading">
        <div><h3>${role}${organization}</h3>${context}</div>
        ${renderPeriod(item.period, ['experience', index, 'period'])}
      </div>
      ${location}
      ${renderList(item.details, ['experience', index, 'details'])}
    </article>
  `
}

function renderEducation(item, index) {
  return `
    <article class="education-card" data-aos="fade-up">
      <div class="card-heading">
        <div>
          <h3>${escapeHtml(item.institution)}</h3>
          <p class="card-subtitle" ${i18nAttributes(['education', index, 'degree'])}>${escapeHtml(item.degree)}</p>
        </div>
        ${renderPeriod(item.period, ['education', index, 'period'])}
      </div>
      ${renderList(item.details, ['education', index, 'details'])}
    </article>
  `
}

function renderSectionHeading(section) {
  const chapterIndex = ui.sections.findIndex(({ id }) => id === section.id)
  const chapterNumber = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][chapterIndex] ?? String(chapterIndex + 1)
  const iconName = sectionIconNames[section.id]

  return `
    <div class="section-heading">
      <span class="chapter-number" aria-hidden="true">${chapterNumber}</span>
      <div class="chapter-copy">
        <p class="eyebrow" ${i18nAttributes(['ui', 'sections', chapterIndex, 'eyebrow'])}>${escapeHtml(section.eyebrow)}</p>
        <div class="section-title-row">
          ${iconName ? `<span class="section-seal" aria-hidden="true"><i data-lucide="${iconName}"></i></span>` : ''}
          <h2 id="${escapeHtml(section.id)}-title">
            <span class="section-title-text" ${i18nAttributes(['ui', 'sections', chapterIndex, 'title'])}>${escapeHtml(section.title)}</span>
            <span class="section-title-underline" aria-hidden="true"></span>
          </h2>
        </div>
      </div>
    </div>
  `
}

function renderSection(section, content, extraClass = '') {
  return `
    <section id="${escapeHtml(section.id)}" class="cv-section relative ${extraClass}" aria-labelledby="${escapeHtml(section.id)}-title">
      ${renderSectionHeading(section)}
      ${content}
    </section>
  `
}

function renderSkills(groups) {
  return `
    <div class="skills-grid">
      ${groups.map((group, groupIndex) => `
        <article class="skill-group" data-aos="fade-up">
          <h3 ${i18nAttributes(['skills', groupIndex, 'category'])}>${escapeHtml(group.category)}</h3>
          <ul class="skill-list">
            ${group.items.map((skill, skillIndex) => `
              <li class="skill-chip">
                <span ${i18nAttributes(['skills', groupIndex, 'items', skillIndex, 'name'])}>${escapeHtml(skill.name)}</span>
                ${skill.level ? `<span class="skill-level">${escapeHtml(skill.level)}</span>` : ''}
              </li>
            `).join('')}
          </ul>
        </article>
      `).join('')}
    </div>
  `
}

function renderLanguages(languages) {
  return `
    <div class="language-grid">
      ${languages.map((language, index) => `
        <article class="language-card">
          <h3 ${i18nAttributes(['languages', index, 'name'])}>${escapeHtml(language.name)}</h3>
          <p class="language-level" ${i18nAttributes(['languages', index, 'level'])}>${escapeHtml(language.level)}</p>
          <span class="language-divider" aria-hidden="true"></span>
        </article>
      `).join('')}
    </div>
  `
}

function renderProject(project, index) {
  return `
    <article class="project-card" data-aos="fade-up">
      <div class="project-topline">
        <span class="project-index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
        ${renderPeriod(project.period, ['projects', index, 'period'])}
      </div>
      <h3 ${i18nAttributes(['projects', index, 'title'])}>${escapeHtml(project.title)}</h3>
      <p class="project-context" ${i18nAttributes(['projects', index, 'context'])}>${escapeHtml(project.context)}</p>
      ${renderList(project.details, ['projects', index, 'details'])}
    </article>
  `
}

function renderVolunteering(item, index) {
  const role = `<span ${i18nAttributes(['volunteering', index, 'role'])}>${escapeHtml(item.role)}</span>`
  const organization = item.organization ? ` · ${escapeHtml(item.organization)}` : ''

  return `
    <article class="volunteer-card" data-aos="fade-up">
      <div class="card-heading">
        <h3>${role}${organization}</h3>
        ${renderPeriod(item.period, ['volunteering', index, 'period'])}
      </div>
      ${renderList(item.details, ['volunteering', index, 'details'])}
    </article>
  `
}

function safeExternalUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''
  } catch {
    return ''
  }
}

function safeLinkedInUrl(value) {
  const href = safeExternalUrl(value)
  if (!href) return ''
  const hostname = new URL(href).hostname.toLowerCase()
  return hostname === 'linkedin.com' || hostname.endsWith('.linkedin.com') ? href : ''
}

function linkedInIcon() {
  return '<svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor"><path d="M5.2 7.5H2.1v10.2h3.1V7.5ZM3.65 2.3a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6ZM18 11.4c0-3.1-1.6-4.5-3.8-4.5-1.8 0-2.6 1-3 1.7V7.5H8.1v10.2h3.1v-5c0-1.3.2-2.6 1.9-2.6 1.7 0 1.7 1.5 1.7 2.7v4.9H18v-6.3Z"/></svg>'
}

function optionalProfileLinks() {
  const linkedInUrl = safeLinkedInUrl(profile.linkedin)
  const githubUrl = safeExternalUrl(profile.github)
  const links = []

  if (linkedInUrl) {
    links.push(`
      <a class="contact-link linkedin-contact" href="${escapeHtml(linkedInUrl)}" target="_blank" rel="noopener noreferrer">
        <span class="linkedin-icon-seal">${linkedInIcon()}</span>
        <span ${i18nAttributes(['ui', 'linkedinLabel'])}>${escapeHtml(ui.linkedinLabel)}</span>
        <i data-lucide="external-link" aria-hidden="true"></i>
      </a>
    `)
  }
  if (githubUrl) {
    links.push(`<a class="text-link" href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ui.githubLabel)}</a>`)
  }
  return links.join('')
}

const sections = Object.fromEntries(ui.sections.map((section) => [section.id, section]))
const nav = ui.sections.map((section, index) => `
  <a class="nav-link" href="#${escapeHtml(section.id)}" ${i18nAttributes(['ui', 'sections', index, 'label'])}>${escapeHtml(section.label)}</a>
`).join('')

const photo = profile.photo
  ? `<img class="profile-photo" src="${escapeHtml(profile.photo)}" alt="${escapeHtml(profile.photoAlt || profile.name)}" />`
  : ''
const portrait = `<div class="hero-portrait${photo ? ' has-photo' : ''}">${photo || `<span class="hero-monogram" aria-hidden="true">${escapeHtml(profile.monogram)}</span>`}</div>`
const emailLink = professionalEmail
  ? `<a href="mailto:${escapeHtml(professionalEmail)}" ${i18nAttributes(['ui', 'emailLabel'], 'aria-label')}>${escapeHtml(professionalEmail)}</a>`
  : ''
const linkedinUrl = safeLinkedInUrl(profile.linkedin)
const linkedinHeroLink = linkedinUrl
  ? `<a class="hero-linkedin" href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer">
      <span class="linkedin-wordmark">${linkedInIcon()}</span>
      <span ${i18nAttributes(['ui', 'linkedinLabel'])}>${escapeHtml(ui.linkedinLabel)}</span>
      <i data-lucide="external-link" aria-hidden="true"></i>
    </a>`
  : ''
const contactEmail = professionalEmail
  ? `<div class="contact-email-wrap">
      <span class="contact-icon-seal" aria-hidden="true"><i data-lucide="mail"></i></span>
      <div class="contact-email-copy">
        <span class="contact-email-label" ${i18nAttributes(['ui', 'emailLabel'])}>${escapeHtml(ui.emailLabel)}</span>
        <a class="contact-email" href="mailto:${escapeHtml(professionalEmail)}">${escapeHtml(professionalEmail)}</a>
      </div>
    </div>`
  : ''
const contactActions = optionalProfileLinks()

app.innerHTML = `
  <a class="skip-link" href="#main-content" ${i18nAttributes(['ui', 'skipToContent'])}>${escapeHtml(ui.skipToContent)}</a>
  <nav class="site-nav" ${i18nAttributes(['ui', 'navigation'], 'aria-label')}>
    <div class="nav-inner flex items-center">
      <a class="nav-monogram" href="#top" aria-label="${escapeHtml(profile.name)}">${escapeHtml(profile.monogram)}</a>
      <div class="nav-links flex items-center">${nav}</div>
      <div class="nav-tools">
        <div class="language-switch" role="group" ${i18nAttributes(['ui', 'languageSelector'], 'aria-label')}>
          <button type="button" class="language-option" data-language="fr" aria-pressed="false" aria-label="${escapeHtml(ui.languageFrench)}" ${i18nAttributes(['ui', 'languageFrench'], 'aria-label')}>FR</button>
          <button type="button" class="language-option" data-language="es" aria-pressed="false" aria-label="${escapeHtml(ui.languageSpanish)}" ${i18nAttributes(['ui', 'languageSpanish'], 'aria-label')}>ES</button>
          <button type="button" class="language-option" data-language="en" aria-pressed="false" aria-label="${escapeHtml(ui.languageEnglish)}" ${i18nAttributes(['ui', 'languageEnglish'], 'aria-label')}>EN</button>
        </div>
        <button class="theme-toggle" type="button" aria-pressed="false">
          <i data-lucide="${activeTheme === 'dark' ? 'sun' : 'moon'}" aria-hidden="true"></i>
        </button>
        <button class="print-button inline-flex items-center" type="button" aria-label="${escapeHtml(ui.print)}" ${i18nAttributes(['ui', 'print'], 'aria-label')}>
          <i data-lucide="printer" aria-hidden="true"></i>
          <span ${i18nAttributes(['ui', 'print'])}>${escapeHtml(ui.print)}</span>
        </button>
      </div>
    </div>
  </nav>
  <main id="main-content" class="page-shell mx-auto">
    <header id="top" class="hero-section flex items-center">
      <div class="hero-copy">
        <p class="hero-kicker" ${i18nAttributes(['profile', 'tagline'])}>${escapeHtml(profile.tagline)}</p>
        <h1 class="hero-name">
          <span class="hero-firstname">${escapeHtml(firstName)}</span>
          ${familyName ? `<span class="hero-family-name">${escapeHtml(familyName)}</span>` : ''}
        </h1>
        <p class="hero-title" ${i18nAttributes(['profile', 'title'])}>${escapeHtml(profile.title)}</p>
        ${university ? `<p class="hero-university">${escapeHtml(university)}</p>` : ''}
        ${portrait}
        <div class="hero-meta">
          <span><span class="meta-dot" aria-hidden="true"></span>${escapeHtml(profile.location)}</span>
          ${emailLink}
        </div>
        <div class="hero-actions">
          <a class="hero-cta" href="#${escapeHtml(sections.profile.id)}">
            <span ${i18nAttributes(['ui', 'discover'])}>${escapeHtml(ui.discover)}</span>
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M10 3.5v12m0 0 4.5-4.5M10 15.5 5.5 11" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </a>
          ${linkedinHeroLink}
        </div>
      </div>
      <div class="hero-frame" aria-hidden="true"></div>
    </header>
    <aside class="search-ribbon" ${i18nAttributes(['ui', 'searchLabel'], 'aria-label')}>
      <span class="ribbon-ornament" aria-hidden="true"></span>
      <p ${i18nAttributes(['profile', 'search'])}>${escapeHtml(profile.search)}</p>
      <span class="ribbon-ornament" aria-hidden="true"></span>
    </aside>

    ${renderSection(sections.profile, `
      <div class="profile-copy" data-aos="fade-up">
        ${currentCv.about.map((paragraph, index) => `<p ${i18nAttributes(['about', index])}>${escapeHtml(paragraph)}</p>`).join('')}
      </div>
    `)}

    ${renderSection(sections.experience, `
      <div class="timeline-list">${currentCv.experience.map(renderExperience).join('')}</div>
    `)}

    ${renderSection(sections.education, `
      <div class="education-grid">${currentCv.education.map(renderEducation).join('')}</div>
    `)}

    ${renderSection(sections.skills, renderSkills(currentCv.skills))}

    ${renderSection(sections.languages, renderLanguages(currentCv.languages))}

    ${renderSection(sections.projects, `
      <div class="project-list">${currentCv.projects.map(renderProject).join('')}</div>
    `, 'project-section')}

    ${renderSection(sections.volunteering, `
      <div class="volunteer-grid">${currentCv.volunteering.map(renderVolunteering).join('')}</div>
    `)}

    ${renderSection(sections.interests, `
      <ul class="interest-list">${currentCv.interests.map((interest, index) => `<li ${i18nAttributes(['interests', index])}>${escapeHtml(interest)}</li>`).join('')}</ul>
    `)}

    ${renderSection(sections.contact, `
      <div class="contact-panel" data-aos="fade-up">
        <div class="contact-details">
          ${contactEmail}
          <p class="contact-location">${escapeHtml(profile.location)}</p>
        </div>
        ${contactActions ? `<div class="contact-actions">${contactActions}</div>` : ''}
      </div>
    `)}
  </main>
  <footer class="site-footer">
    <span>${escapeHtml(profile.name)}</span>
    <span ${i18nAttributes(['profile', 'title'])}>${escapeHtml(profile.title)}</span>
    <a href="./mentions-legales.html" ${i18nAttributes(['ui', 'legalLabel'])}>${escapeHtml(ui.legalLabel)}</a>
  </footer>
`

const iconSet = {
  UserRound,
  BriefcaseBusiness,
  GraduationCap,
  Wrench,
  Languages,
  FileText,
  HeartHandshake,
  Palette,
  Mail,
  Printer,
  ExternalLink,
  Moon,
  Sun,
}

createIcons({
  icons: iconSet,
  root: app,
  attrs: { 'aria-hidden': 'true', 'stroke-width': '1.5' },
})

function updateThemeControl() {
  const button = app.querySelector('.theme-toggle')
  if (!button) return
  const icon = document.createElement('i')
  icon.dataset.lucide = activeTheme === 'dark' ? 'sun' : 'moon'
  icon.setAttribute('aria-hidden', 'true')
  button.replaceChildren(icon)
  button.setAttribute('aria-label', activeTheme === 'dark' ? ui.themeToLight : ui.themeToDark)
  button.title = activeTheme === 'dark' ? ui.themeToLight : ui.themeToDark
  button.setAttribute('aria-pressed', String(activeTheme === 'dark'))
  createIcons({ icons: iconSet, root: button, attrs: { 'aria-hidden': 'true', 'stroke-width': '1.5' } })
}

function applyTheme(theme, persist = true) {
  activeTheme = theme
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#10271f' : '#18382c')
  if (persist) savePreference(THEME_STORAGE_KEY, theme)
  updateThemeControl()
}

function applyLanguage(language, persist = true) {
  if (!LANGUAGES.includes(language)) return
  activeLanguage = language
  currentCv = localizedData(language)
  profile = currentCv.profile
  ui = currentCv.ui
  document.documentElement.lang = language
  document.title = `${profile.name} — ${profile.title}`

  for (const element of app.querySelectorAll('[data-i18n-path]')) {
    let value
    try {
      const path = JSON.parse(element.dataset.i18nPath)
      value = path.reduce((node, key) => node?.[key], currentCv)
    } catch {
      continue
    }
    if (typeof value !== 'string') continue
    const attribute = element.dataset.i18nAttribute
    if (attribute) element.setAttribute(attribute, value)
    else element.textContent = value
  }

  for (const button of app.querySelectorAll('[data-language]')) {
    const selected = button.dataset.language === language
    button.setAttribute('aria-pressed', String(selected))
  }
  if (persist) savePreference(LANGUAGE_STORAGE_KEY, language)
  updateThemeControl()
  if (pageAnimationsReady) {
    AOS.refreshHard()
    ScrollTrigger.refresh()
  }
}

app.querySelector('.print-button').addEventListener('click', () => window.print())
app.querySelectorAll('[data-language]').forEach((button) => {
  button.addEventListener('click', () => applyLanguage(button.dataset.language))
})
app.querySelector('.theme-toggle').addEventListener('click', () => {
  applyTheme(activeTheme === 'dark' ? 'light' : 'dark')
})

applyLanguage(activeLanguage, false)
applyTheme(activeTheme, false)

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
AOS.init({
  once: true,
  duration: prefersReducedMotion ? 0 : 650,
  offset: 48,
  disable: prefersReducedMotion,
})

const motionMedia = gsap.matchMedia()
motionMedia.add('(prefers-reduced-motion: no-preference)', () => {
  const firstNameElement = document.querySelector('.hero-firstname')
  const familyNameElement = document.querySelector('.hero-family-name')

  if (firstNameElement && familyNameElement) {
    gsap.timeline({ defaults: { ease: 'power2.out' } })
      .fromTo(firstNameElement, {
        clipPath: 'inset(0 100% 0 0)',
      }, {
        clipPath: 'inset(0 0% 0 0)',
        duration: 0.85,
      })
      .fromTo(familyNameElement, {
        autoAlpha: 0,
        y: 5,
      }, {
        autoAlpha: 1,
        y: 0,
        duration: 0.4,
      }, '-=0.08')
  }

  document.querySelectorAll('.section-heading').forEach((heading) => {
    const chapterNumber = heading.querySelector('.chapter-number')
    const underline = heading.querySelector('.section-title-underline')
    if (!chapterNumber || !underline) return

    gsap.timeline({
      scrollTrigger: {
        trigger: heading,
        start: 'top 82%',
        once: true,
      },
    })
      .fromTo(chapterNumber, {
        autoAlpha: 0,
        y: 8,
      }, {
        autoAlpha: 1,
        y: 0,
        duration: 0.42,
        ease: 'power2.out',
      })
      .fromTo(underline, {
        scaleX: 0,
      }, {
        scaleX: 1,
        duration: 0.55,
        ease: 'power2.out',
      }, 0.08)
  })

  const languagesSection = document.querySelector('#languages')
  const languageRows = gsap.utils.toArray('.language-card')
  const languageDividers = gsap.utils.toArray('.language-divider')

  if (languagesSection && languageRows.length) {
    gsap.timeline({
      scrollTrigger: {
        trigger: languagesSection,
        start: 'top 78%',
        once: true,
      },
    })
      .fromTo(languageRows, {
        autoAlpha: 0,
        y: 10,
      }, {
        autoAlpha: 1,
        y: 0,
        duration: 0.4,
        stagger: 0.12,
        ease: 'power2.out',
      })
      .fromTo(languageDividers, {
        scaleX: 0,
      }, {
        scaleX: 1,
        duration: 0.5,
        stagger: 0.12,
        ease: 'power2.out',
      }, 0.08)
  }

  void document.fonts.ready.then(() => ScrollTrigger.refresh())
})
pageAnimationsReady = true

const navLinks = [...document.querySelectorAll('.nav-link')]
const sectionObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue
    navLinks.forEach((link) => {
      if (link.hash === `#${entry.target.id}`) {
        link.setAttribute('aria-current', 'location')
      } else {
        link.removeAttribute('aria-current')
      }
    })
  }
}, { rootMargin: '-30% 0px -60% 0px' })

ui.sections.forEach(({ id }) => {
  const section = document.getElementById(id)
  if (section) sectionObserver.observe(section)
})
