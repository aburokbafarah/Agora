import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useMockAuth } from '../context/useMockAuth'

const pillars = [
  { title: 'Discover', line: 'See what people are raising in your city and across the country.' },
  { title: 'Understand', line: 'Back every issue with real public data, in plain language.' },
  { title: 'Act', line: 'Pledge, volunteer, share, or simply stand behind what matters.' },
]

const ease = [0.2, 0.8, 0.2, 1] as const

export default function Home() {
  const { user } = useMockAuth()

  return (
    <main className="landing">
      <section className="landing-hero">
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease }}
        >
          Be the <span className="landing-accent">change</span> you want to see in the world.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.08, ease }}
        >
          Find the issues near you. See the data. Meet the people who care.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.16, ease }}
        >
          <Link className="btn btn-primary landing-cta" to={user ? '/near-me' : '/signup'}>
            Find issues near me
          </Link>
        </motion.div>
      </section>

      <section className="landing-pillars" aria-label="How Agora works">
        {pillars.map((pillar) => (
          <motion.div
            key={pillar.title}
            className="landing-pillar"
            initial={{ opacity: 0, y: 48 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.3, ease }}
          >
            <h2>{pillar.title}</h2>
            <p>{pillar.line}</p>
          </motion.div>
        ))}
      </section>
    </main>
  )
}
