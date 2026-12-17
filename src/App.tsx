import { RouterProvider } from 'react-router-dom'
import { Suspense } from 'react'
import { Loading } from './components/ui'
import { AppProviders } from './app/providers'
import { router } from './app/router'

function App() {
  return (
    <AppProviders>
      <Suspense fallback={<Loading label="Chargement de la page…" />}><RouterProvider router={router} /></Suspense>
    </AppProviders>
  )
}

export default App
