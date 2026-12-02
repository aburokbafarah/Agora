import CloseIcon from '@mui/icons-material/Close'
import { Dialog, Slide } from '@mui/material'
import type { TransitionProps } from '@mui/material/transitions'
import { useEffect, useRef, type ReactElement } from 'react'
import { useReducedMotion } from '../hooks/useReducedMotion'

const POSTER = '/videos/get-started-trees-poster.jpg'
const VIDEO = '/videos/get-started-trees.mp4'

type GetStartedPanelProps = {
  open: boolean
  onClose: () => void
  onChoose: (mode: 'login' | 'signup') => void
}

function SlideIn(props: TransitionProps & { children: ReactElement }) {
  return <Slide {...props} direction="left" />
}

// MUI's Dialog provides the focus trap, Escape handling and scroll lock. Its z-index sits
// between the navbar (1100) and the sign-in drawer (1200) so the form opens above the panel.
export default function GetStartedPanel({ open, onClose, onChoose }: GetStartedPanelProps) {
  const reducedMotion = useReducedMotion()
  const video = useRef<HTMLVideoElement>(null)
  // The Dialog only mounts its content while open, so the video is not requested until the panel
  // first opens. It stays mounted during the closing slide, so pause it as soon as closing starts.
  useEffect(() => { if (!open) video.current?.pause() }, [open])

  return (
    <Dialog
      fullScreen
      open={open}
      onClose={onClose}
      aria-labelledby="get-started-title"
      sx={{ zIndex: 1150 }}
      slots={{ transition: SlideIn }}
      slotProps={{ paper: { className: 'get-started-panel' } }}
    >
      {reducedMotion
        ? <img className="get-started-media" src={POSTER} alt="" />
        : <video ref={video} className="get-started-media" autoPlay muted loop playsInline preload="auto" poster={POSTER} aria-hidden="true"><source src={VIDEO} type="video/mp4" /></video>}
      <div className="get-started-overlay" aria-hidden="true" />
      <header className="get-started-bar">
        <div className="get-started-start">
          <button className="nav-icon-button" type="button" aria-label="Close" onClick={onClose}><CloseIcon fontSize="small" /></button>
          <p className="get-started-label">GET STARTED</p>
        </div>
        <div className="get-started-links">
          <button className="get-started-label" type="button" onClick={() => onChoose('signup')}>SIGN UP</button>
          <button className="get-started-label" type="button" onClick={() => onChoose('login')}>LOG IN</button>
        </div>
      </header>
      <div className="get-started-body">
        <h2 id="get-started-title">Ready to help your community?</h2>
        <div className="get-started-choices">
          <button className="nav-cta" type="button" onClick={() => onChoose('signup')}>Sign up</button>
          <button className="get-started-secondary" type="button" onClick={() => onChoose('login')}>Log in</button>
        </div>
      </div>
    </Dialog>
  )
}
