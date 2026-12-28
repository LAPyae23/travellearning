import {AuthScreen} from './components/AuthScreen'
import React from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import {start, rank} from './game/session'

const Game = React.lazy(() => import('./Game'))
createRoot(document.querySelector('#root')!).render(
 <AuthScreen start={start} rank={rank} game={sign =>
  <React.Suspense fallback={<div role="status">Loading KOMOREBI…</div>}>
   <Game sign={sign}/>
  </React.Suspense>
 }/>
)
