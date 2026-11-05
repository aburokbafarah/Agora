import CloseIcon from '@mui/icons-material/Close'
import { Dialog, Slide } from '@mui/material'
import type { TransitionProps } from '@mui/material/transitions'
import type { ReactElement } from 'react'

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
