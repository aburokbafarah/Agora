import { Box, Container } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

type PageSectionProps = {
  id: string
  backgroundColor: string
  children: ReactNode
  minHeight?: string
}

export default function PageSection({
  id,
  backgroundColor,
  children,
  minHeight = '85vh',
}: PageSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const node = sectionRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
        }
      },
      { threshold: 0.15 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <Box
      component="section"
      id={id}
      ref={sectionRef}
      sx={{
        position: 'relative',
        backgroundColor,
        minHeight,
        display: 'flex',
        alignItems: 'center',
        opacity: isVisible ? 1 : 0.25,
        transform: isVisible ? 'translateY(0)' : 'translateY(24px)',
        transition: 'opacity 0.9s ease, transform 0.9s ease',
      }}
    >
      <Container maxWidth="lg" sx={{ py: { xs: 8, md: 10 } }}>
        {children}
      </Container>
    </Box>
  )
}
