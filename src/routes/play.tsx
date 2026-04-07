import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/play')({
  beforeLoad: ({ location }) => {
    if (location.pathname === '/play') {
      throw redirect({ to: '/lobby', replace: true })
    }
  },
  component: PlayRouteShell,
})

function PlayRouteShell() {
  return <Outlet />
}
