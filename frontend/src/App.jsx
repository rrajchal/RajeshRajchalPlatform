import { useState } from 'react'
import { checkApi } from './api.js'

function App() {
  const [status, setStatus] = useState('idle')

  async function connect() {
    setStatus('checking')
    setStatus(await checkApi() ? 'online' : 'offline')
  }

  return (
    <main>
      <span className="label">Software engineer</span>
      <h1>Hello, I'm Rajesh Rajchal.</h1>
      <p>Welcome to my personal website.</p>
      <section aria-label="API connection">
        <button onClick={connect} disabled={status === 'checking'}>
          {status === 'checking' ? 'Checking…' : 'Check API connection'}
        </button>
        <span role="status">
          {status === 'online' && 'API connected.'}
          {status === 'offline' && 'Could not reach the API. Try again later.'}
        </span>
      </section>
    </main>
  )
}

export default App
