import { useState } from 'react'
import { checkApi } from './api.js'
import Background from './resume/Background.jsx'
import portrait from './assets/rajesh.jpg'

const resumePdf = Object.values(import.meta.glob('./resume/Resume_Rajesh-Rajchal.pdf', {
  eager: true, import: 'default', query: '?url',
}))[0]

const pages = { '/': 'Home', '/applications': 'Applications', '/projects': 'Projects', '/resume': 'Resume', '/contact': 'Contact' }
const tools = [
  ['merge-pdf', 'Merge PDF', 'Combine multiple PDF files into one document in your preferred order.', 'M6 3h8l5 5v13H6z M14 3v6h5 M10 15h5m-2.5-2.5v5', ['Select PDF files', 'Arrange files', 'Merge', 'Download']],
  ['duplicates', 'Duplicate images', 'Find identical photos in a folder and review the extra copies.', 'M8 3h13v13H8z M4 8H3v13h13v-1 M9 14l5-5 6 6', ['Choose a folder', 'Find exact matches', 'Review copies', 'Confirm removal']],
  ['similar', 'Similar images', 'Compare similar photos side by side and choose which ones to keep.', 'M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M16 8a1 1 0 1 0 0 .1', ['Choose a folder', 'Group similar photos', 'Compare photos', 'Confirm removal']],
]

function Applications({ home = false }) {
  return <section>
    {home ? <h2>Applications in development</h2> : <h1>Applications</h1>}
    <div className="grid">{tools.map(([slug, label, description, icon], i) =>
      <a className="card" key={slug} href={'/applications/' + slug}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon}/></svg>
        <h3>{label}</h3><p>{description}</p>
        <small>{i === 0 ? 'First planned tool' : 'Planned'}</small>
      </a>)}</div>
  </section>
}

function Home() {
  return <>
    <section className="hero">
      <div>
        <small>Software engineer · Colorado</small>
        <h1>Hello, I'm <br/>Rajesh Rajchal<span>.</span></h1>
        <p>I'm a software engineer based in Colorado. I build Java applications, work on satellite ground systems, and enjoy teaching people how to program.</p>
        <div className="actions"><a className="button" href="/applications">Explore applications ↗</a><a className="outline" href="/resume">View resume</a></div>
      </div>
      <aside>
        <img className="portrait" src={portrait} alt="Rajesh Rajchal" width="168" height="168" />
        <small>At a glance</small>
        <div><h3>10+ years</h3>Professional and academic experience</div>
        <div><h3>Software engineering</h3>Desktop, web and satellite systems</div>
        <div><h3>Programming education</h3>Teaching and mentoring</div>
      </aside>
    </section>
    <Applications home/>
    <Background/>
  </>
}

function Projects() {
  const [status, setStatus] = useState('idle')
  async function connect() {
    setStatus('checking')
    setStatus(await checkApi() ? 'online' : 'offline')
  }
  return <section>
    <small>Projects</small><h1>Personal website</h1>
    <p>I host this React site on an Ubuntu server in Colorado. Cloudflare Tunnel connects visitors to Nginx, which serves the frontend and forwards the health check to a Spring Boot API.</p>
    <div className="actions">
      <button onClick={connect} disabled={status === 'checking'}>{status === 'checking' ? 'Checking…' : 'Check API connection'}</button>
      <span role="status">{status === 'online' && 'API connected.'}{status === 'offline' && 'Could not reach the API. Try again later.'}</span>
    </div>
  </section>
}

function Content({ path, tool }) {
  if (tool) return <section>
    <a href="/applications">← Applications</a>
    <h1>{tool[1]}</h1><p>{tool[2]}</p>
    <h2>Planned workflow</h2>
    <ol>{tool[4].map(step => <li key={step}>{step}</li>)}</ol>
    <p>This tool is still in development. File selection and processing are unavailable.</p>
  </section>
  switch (path) {
    case '/': return <Home/>
    case '/applications': return <Applications/>
    case '/projects': return <Projects/>
    case '/resume': return <>
      <div className="resume"><div><small>Software engineer · Colorado</small><h1>Rajesh Rajchal</h1></div>
        {resumePdf && <a className="button" href={resumePdf} target="_blank" rel="noopener">Print / Save PDF ↗</a>}</div>
      <Background full/>
    </>
    case '/contact': return <section>
      <small>Contact</small><h1>Get in touch</h1>
      <p>Interested in my projects or programming education? You can find my work and profile on GitHub.</p>
      <div className="actions"><a className="button" href="https://github.com/rrajchal">GitHub profile ↗</a><a href="https://rrajchal.github.io/aboutme/">Earlier About Me page ↗</a></div>
    </section>
    default: return <section><h1>Page not found</h1><a href="/">Return home</a></section>
  }
}

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const tool = tools.find(([slug]) => path === '/applications/' + slug)
  const active = tool ? '/applications' : path
  return <>
    <header><div className="wrap">
      <a className="brand" href="/"><b>RR</b> Rajesh Rajchal</a>
      <nav>{Object.entries(pages).map(([url, title]) =>
        <a key={url} href={url} aria-current={url === active ? 'page' : undefined}>{title}</a>)}</nav>
    </div></header>
    <main className="wrap"><Content path={path} tool={tool}/></main>
    <footer className="wrap">© {new Date().getFullYear()} Rajesh Rajchal · Colorado</footer>
  </>
}
