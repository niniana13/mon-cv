import './style.css'
import AOS from 'aos'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  BriefcaseBusiness,
  FileText,
  GraduationCap,
  HeartHandshake,
  Languages,
  Mail,
  Palette,
  Printer,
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
const { profile, ui } = cv
const professionalEmail = profile.professionalEmail?.trim() ?? ''
const nameParts = profile.name.trim().split(/\s+/).filter(Boolean)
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

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

function renderList(items = []) {
  if (!items.length) return ''

  return `  <ul class="detail-list grid gap-2">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
}

function renderPeriod(period) {
  return period ? `<p class="card-period">${escapeHtml(period)}</p>` : ''
}

function renderExperience(item) {
  const heading = [item.role, item.organization].filter(Boolean).map(escapeHtml).join(' · ')
  const context = item.context ? `<span class="context-label">${escapeHtml(item.context)}</span>` : ''
  const location = item.location ? `<p class="card-location">${escapeHtml(item.location)}</p>` : ''

  return `
    <article class="timeline-card ${item.featured ? 'timeline-card-featured' : 'timeline-card-compact'}" data-aos="fade-up">
      <div class="card-heading">
        <div><h3>${heading}</h3>${context}</div>
        ${renderPeriod(item.period)}
      </div>
      ${location}
      ${renderList(item.details)}
    </article>
  `
}

function renderEducation(item) {
  return `
    <article class="education-card" data-aos="fade-up">
      <div class="card-heading">
        <div>
          <h3>${escapeHtml(item.institution)}</h3>
          <p class="card-subtitle">${escapeHtml(item.degree)}</p>
        </div>
        ${renderPeriod(item.period)}
      </div>
      ${renderList(item.details)}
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
        <p class="eyebrow">${escapeHtml(section.eyebrow)}</p>
        <div class="section-title-row">
          ${iconName ? `<span class="section-seal" aria-hidden="true"><i data-lucide="${iconName}"></i></span>` : ''}
          <h2 id="${escapeHtml(section.id)}-title">
            <span class="section-title-text">${escapeHtml(section.title)}</span>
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
      ${groups.map((group) => `
        <article class="skill-group" data-aos="fade-up">
          <h3>${escapeHtml(group.category)}</h3>
          <ul class="skill-list">
            ${group.items.map((skill) => `
              <li class="skill-chip">
                <span>${escapeHtml(skill.name)}</span>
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
      ${languages.map((language) => `
        <article class="language-card">
          <h3>${escapeHtml(language.name)}</h3>
          <p class="language-level">${escapeHtml(language.level)}</p>
          <span class="language-divider" aria-hidden="true"></span>
        </article>
      `).join('')}
    </div>
  `
}

function renderProject(project) {
  return `
    <article class="project-card" data-aos="fade-up">
      <div class="project-topline">
        <span class="project-index" aria-hidden="true">01</span>
        ${renderPeriod(project.period)}
      </div>
      <h3>${escapeHtml(project.title)}</h3>
      <p class="project-context">${escapeHtml(project.context)}</p>
      ${renderList(project.details)}
    </article>
  `
}

function renderVolunteering(item) {
  const organization = item.organization ? ` · ${escapeHtml(item.organization)}` : ''

  return `
    <article class="volunteer-card" data-aos="fade-up">
      <div class="card-heading">
        <h3>${escapeHtml(item.role)}${organization}</h3>
        ${renderPeriod(item.period)}
      </div>
      ${renderList(item.details)}
    </article>
  `
}

function safeExternalUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

function optionalProfileLinks() {
  return [
    profile.linkedin && { label: ui.linkedinLabel, href: profile.linkedin },
    profile.github && { label: ui.githubLabel, href: profile.github },
  ].filter(Boolean).map((link) => {
    const href = safeExternalUrl(link.href)
    if (!href) return ''
    return `<a class="text-link" href="${escapeHtml(href)}" target="_blank" rel="noreferrer">${escapeHtml(link.label)}</a>`
  }).join('')
}

const sections = Object.fromEntries(ui.sections.map((section) => [section.id, section]))
const nav = ui.sections.map((section) => `
  <a class="nav-link" href="#${escapeHtml(section.id)}">${escapeHtml(section.label)}</a>
`).join('')

const photo = profile.photo
  ? `<img class="profile-photo" src="${escapeHtml(profile.photo)}" alt="${escapeHtml(profile.photoAlt || profile.name)}" />`
  : ''
const portrait = `<div class="hero-portrait${photo ? ' has-photo' : ''}">${photo || `<span class="hero-monogram" aria-hidden="true">${escapeHtml(profile.monogram)}</span>`}</div>`
const emailLink = professionalEmail
  ? `<a href="mailto:${escapeHtml(professionalEmail)}">${escapeHtml(professionalEmail)}</a>`
  : ''
const contactActions = [
  professionalEmail
    ? `<a class="contact-button" href="mailto:${escapeHtml(professionalEmail)}">${escapeHtml(ui.emailLink)}</a>`
    : '',
  optionalProfileLinks(),
].filter(Boolean).join('')

app.innerHTML = `
  <a class="skip-link" href="#main-content">${escapeHtml(ui.skipToContent)}</a>
  <nav class="site-nav" aria-label="${escapeHtml(ui.navigation)}">
    <div class="nav-inner flex items-center">
      <a class="nav-monogram" href="#top" aria-label="${escapeHtml(profile.name)}">${escapeHtml(profile.monogram)}</a>
      <div class="nav-links flex items-center">${nav}</div>
      <button class="print-button inline-flex items-center" type="button" aria-label="${escapeHtml(ui.print)}">
        <i data-lucide="printer" aria-hidden="true"></i>
        <span>${escapeHtml(ui.print)}</span>
      </button>
    </div>
  </nav>
  <main id="main-content" class="page-shell mx-auto">
    <header id="top" class="hero-section flex items-center">
      <div class="hero-copy">
        <p class="hero-kicker">${escapeHtml(profile.tagline)}</p>
        <h1 class="hero-name">
          <span class="hero-firstname">${escapeHtml(firstName)}</span>
          ${familyName ? `<span class="hero-family-name">${escapeHtml(familyName)}</span>` : ''}
        </h1>
        <p class="hero-title">${escapeHtml(profile.title)}</p>
        ${university ? `<p class="hero-university">${escapeHtml(university)}</p>` : ''}
        ${portrait}
        <div class="hero-meta">
          <span><span class="meta-dot" aria-hidden="true"></span>${escapeHtml(profile.location)}</span>
          ${emailLink}
        </div>
        <a class="hero-cta" href="#${escapeHtml(sections.profile.id)}">
          <span>Découvrir mon parcours</span>
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M10 3.5v12m0 0 4.5-4.5M10 15.5 5.5 11" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
      </div>
      <div class="hero-frame" aria-hidden="true"></div>
    </header>
    <aside class="search-ribbon" aria-label="Recherche de stage">
      <span class="ribbon-ornament" aria-hidden="true"></span>
      <p>${escapeHtml(profile.search)}</p>
      <span class="ribbon-ornament" aria-hidden="true"></span>
    </aside>

    ${renderSection(sections.profile, `
      <div class="profile-copy" data-aos="fade-up">
        ${cv.about.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}
      </div>
    `)}

    ${renderSection(sections.experience, `
      <div class="timeline-list">${cv.experience.map(renderExperience).join('')}</div>
    `)}

    ${renderSection(sections.education, `
      <div class="education-grid">${cv.education.map(renderEducation).join('')}</div>
    `)}

    ${renderSection(sections.skills, renderSkills(cv.skills))}

    ${renderSection(sections.languages, renderLanguages(cv.languages))}

    ${renderSection(sections.projects, `
      <div class="project-list">${cv.projects.map(renderProject).join('')}</div>
    `, 'project-section')}

    ${renderSection(sections.volunteering, `
      <div class="volunteer-grid">${cv.volunteering.map(renderVolunteering).join('')}</div>
    `)}

    ${renderSection(sections.interests, `
      <ul class="interest-list">${cv.interests.map((interest) => `<li>${escapeHtml(interest)}</li>`).join('')}</ul>
    `)}

    ${renderSection(sections.contact, `
      <div class="contact-panel" data-aos="fade-up">
        <div>
          ${professionalEmail ? `<a class="contact-email" href="mailto:${escapeHtml(professionalEmail)}">${escapeHtml(professionalEmail)}</a>` : ''}
          <p class="contact-location">${escapeHtml(profile.location)}</p>
        </div>
        ${contactActions ? `<div class="contact-actions">${contactActions}</div>` : ''}
      </div>
    `)}
  </main>
  <footer class="site-footer">
    <span>${escapeHtml(profile.name)}</span>
    <span>${escapeHtml(profile.title)}</span>
    <a href="/mentions-legales.html">${escapeHtml(ui.legalLabel)}</a>
  </footer>
`

createIcons({
  icons: {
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
  },
  root: app,
  attrs: { 'aria-hidden': 'true', 'stroke-width': '1.5' },
})

document.title = `${profile.name} — ${profile.title}`
document.querySelector('.print-button').addEventListener('click', () => window.print())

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
