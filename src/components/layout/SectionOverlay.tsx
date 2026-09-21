import CloseIcon from '@mui/icons-material/Close'
import { Box, Fade, IconButton, Modal, Typography } from '@mui/material'
import { useEffect } from 'react'

type SectionOverlayProps = {
  open: boolean
  onClose: () => void
  title: string
  eyebrow: string
  body: string[]
}

export default function SectionOverlay({
  open,
  onClose,
  title,
  eyebrow,
  body,
}: SectionOverlayProps) {
  const releaseScrollLock = () => {
    if (typeof document === 'undefined') return

    document.body.style.overflow = ''
    document.documentElement.style.overflow = ''
  }

  const handleClose = () => {
    releaseScrollLock()
    onClose()
  }

  useEffect(() => {
    if (!open) {
      releaseScrollLock()
      return
    }

    const previousBodyOverflow = document.body.style.overflow
    const previousHtmlOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousHtmlOverflow
    }
  }, [open])

  return (
    <Modal
      open={open}
      onClose={handleClose}
      aria-labelledby="section-overlay-title"
      hideBackdrop
    >
      <Fade in={open} timeout={350}>
        <Box
          sx={{
            position: 'fixed',
            top: 88,
            left: 0,
            right: 0,
            bottom: 0,
            overflowY: 'auto',
            px: { xs: 2, md: 4 },
            py: { xs: 3, md: 5 },
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <Box
            role="dialog"
            aria-modal="true"
            aria-labelledby="section-overlay-title"
            sx={{
              pointerEvents: 'auto',
              width: '100%',
              maxWidth: 1200,
              minHeight: 'calc(100vh - 120px)',
              backgroundColor: 'rgba(245, 241, 234, 0.72)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(17, 24, 39, 0.06)',
              borderRadius: 4,
              p: { xs: 3, md: 5 },
              boxShadow: '0 28px 80px rgba(17, 24, 39, 0.12)',
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
              <IconButton
                aria-label="Close overlay"
                onClick={handleClose}
                sx={{
                  color: 'text.primary',
                  '&:hover': { backgroundColor: 'rgba(17, 24, 39, 0.04)' },
                }}
              >
                <CloseIcon />
              </IconButton>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 820 }}>
              <Typography variant="overline" sx={{ color: '#4b5563', letterSpacing: '0.18em' }}>
                {eyebrow}
              </Typography>
              <Typography id="section-overlay-title" variant="h2" sx={{ color: '#171412', fontSize: { xs: '2.5rem', md: '4rem' } }}>
                {title}
              </Typography>
            </Box>

            <Box sx={{ mt: 4, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              {body.map((paragraph) => (
                <Typography key={paragraph} variant="body1" sx={{ color: '#2f2d2b', lineHeight: 1.8, fontSize: '1.08rem' }}>
                  {paragraph}
                </Typography>
              ))}
            </Box>
          </Box>
        </Box>
      </Fade>
    </Modal>
  )
}
