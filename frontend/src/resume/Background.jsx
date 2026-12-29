import { jobs, skills, education } from './profile.js'

export default function Background({ full = false }) {
  return <>
    <section>
      <h2>Professional experience</h2>
      {jobs.slice(0, full ? jobs.length : 4).map(([dates, title, company, summary]) =>
        <article className="job" key={company}>
          <small>{dates}</small>
          <div><h3>{title}</h3><strong>{company}</strong>{summary && <p>{summary}</p>}</div>
        </article>)}
      {!full && <a href="/resume">Full resume →</a>}
    </section>
    <section><h2>Technical skills</h2>
      <div className="tags">{skills.map(skill => <span key={skill}>{skill}</span>)}</div>
    </section>
    <section><h2>Education</h2>
      <div className="grid">
        {education.map(([degree, school]) =>
          <article key={degree}><h3>{degree}</h3>{school}</article>)}
      </div>
    </section>
  </>
}
