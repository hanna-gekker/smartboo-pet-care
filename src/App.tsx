import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useLocation, useNavigate } from 'react-router'
import { BooSheet } from './components/BooSheet'
import { Intro } from './components/Intro'
import { TabBar, type Tab } from './components/TabBar'
import { Toast } from './components/Toast'
import { useAccount } from './data/useAccount'
import { useApp } from './data/useApp'
import { useUi } from './data/useUi'
import { onReminderTap } from './lib/reminders'
import { applyTheme } from './lib/theme'
import { taskState } from './lib/tasks'
import { PetFolder } from './screens/PetFolder'
import { AddPet } from './screens/AddPet'
import { PetForm } from './screens/PetForm'
import { Routine } from './screens/Routine'
import { Papers } from './screens/Papers'
import { PetList } from './screens/PetList'
import { Schedule } from './screens/Schedule'
import { Settings } from './screens/Settings'
import { AddVet } from './screens/settings/AddVet'
import { Account } from './screens/settings/Account'
import { AiConsent } from './screens/settings/AiConsent'
import { SignIn } from './screens/settings/SignIn'
import { Privacy } from './screens/settings/Privacy'
import { Profile } from './screens/settings/Profile'
import { Share } from './screens/Share'
import { Today } from './screens/Today'
import { Vaccines } from './screens/Vaccines'
import { Welcome } from './screens/Welcome'

/** Toasts that are good news: "Saved …", "… added to Rocky’s schedule", "Ear drops — done", "3 reminders set". */
const GOOD_NEWS = /^Saved|added to|— done$|reminders? set$/

/** Screens without the tab bar: first launch and focused flows. */
const NO_TAB_BAR = ['/welcome', '/pets/new', '/share', '/settings/profile', '/settings/vet', '/settings/sign-in', '/settings/account']

/** The tab that is open for a path, if any (Settings has none). */
function tabFor(pathname: string): Tab | undefined {
  if (pathname === '/') return 'today'
  // Schedule opens from Today and stays under its tab
  if (pathname.startsWith('/schedule')) return 'today'
  if (pathname.startsWith('/papers')) return 'papers'
  if (pathname.startsWith('/pets')) return 'pets'
}

// The component check page exists only while developing (npm run dev). It is left out of the finished app.
const ComponentsPage = import.meta.env.DEV ? lazy(() => import('./dev/ComponentsPage')) : null

function Shell() {
  const { pathname } = useLocation()
  const hasPets = useApp((s) => s.pets.length > 0)
  const openBoo = useUi((s) => s.openBoo)
  // A dot on Today while anything is overdue
  const overdue = useApp((s) => s.tasks.some((x) => taskState(x) === 'waiting'))
  // Boo hops when something was saved or done (not when something was deleted, skipped or stopped)
  const cheer = useUi((s) => (s.toast && GOOD_NEWS.test(s.toast.text) ? s.toast.id : undefined))

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // A tapped reminder opens Schedule on its task's day
  const navigate = useNavigate()
  useEffect(() => onReminderTap((path) => navigate(path)), [navigate])

  // Welcome shows only until the first pet exists.
  let redirect: string | undefined
  if (!hasPets && pathname !== '/welcome' && pathname !== '/pets/new') redirect = '/welcome'
  if (hasPets && pathname === '/welcome') redirect = '/'

  const hideTabBar = NO_TAB_BAR.includes(pathname) || pathname.endsWith('/edit') || pathname.endsWith('/routine')
  // Boo's sheet and the toast stay mounted across screens, so a flow in the sheet survives navigation.
  return (
    <div className="mx-auto max-w-560">
      {redirect ? <Navigate to={redirect} replace /> : <Outlet />}
      {!redirect && !hideTabBar && <TabBar active={tabFor(pathname)} overdue={overdue} cheer={cheer} onBoo={() => openBoo()} />}
      <BooSheet />
      <Toast />
    </div>
  )
}

const router = createBrowserRouter([
  ...(ComponentsPage
    ? [
        {
          path: '/components',
          element: (
            <Suspense>
              <ComponentsPage />
            </Suspense>
          ),
        },
      ]
    : []),
  {
    element: <Shell />,
    children: [
      { path: '/welcome', element: <Welcome /> },
      { path: '/', element: <Today /> },
      { path: '/schedule', element: <Schedule /> },
      { path: '/papers', element: <Papers /> },
      { path: '/pets', element: <PetList /> },
      { path: '/pets/new', element: <AddPet /> },
      { path: '/pets/:id', element: <PetFolder /> },
      { path: '/pets/:id/edit', element: <PetForm /> },
      { path: '/pets/:id/vaccines', element: <Vaccines /> },
      { path: '/pets/:id/routine', element: <Routine /> },
      { path: '/share', element: <Share /> },
      { path: '/settings', element: <Settings /> },
      { path: '/settings/profile', element: <Profile /> },
      { path: '/settings/vet', element: <AddVet /> },
      { path: '/settings/privacy', element: <Privacy /> },
      { path: '/settings/ai', element: <AiConsent /> },
      { path: '/settings/sign-in', element: <SignIn /> },
      { path: '/settings/account', element: <Account /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

export default function App() {
  const loaded = useApp((s) => s.loaded)
  const init = useApp((s) => s.init)
  const theme = useApp((s) => s.settings.theme)

  useEffect(() => {
    void init()
    // Who is signed in, if anyone (an account is optional)
    void useAccount.getState().init()
  }, [init])

  // Settings → Appearance
  useEffect(() => applyTheme(theme), [theme])

  // A short hello from Boo when the iPhone app starts (in a browser: add ?intro to the address)
  const [intro, setIntro] = useState(() => Capacitor.isNativePlatform() || new URLSearchParams(location.search).has('intro'))
  const endIntro = useCallback(() => setIntro(false), [])

  return (
    <>
      {loaded && <RouterProvider router={router} />}
      {intro && <Intro onDone={endIntro} />}
    </>
  )
}
