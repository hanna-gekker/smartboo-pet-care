// Settings → Account, signed in (mock-up approved Dec 17): who is signed in, Sign out, Delete account.
// Deleting is asked for once more in a bottom sheet (Apple asks any app with an account to offer it inside the app).

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { BottomSheet } from '../../components/BottomSheet'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { ListRow } from '../../components/ListRow'
import { StackScreen } from '../../components/ui'
import { useAccount } from '../../data/useAccount'
import { useUi } from '../../data/useUi'
import { ACCOUNT_ERRORS, AccountError } from '../../lib/account'

const say = (e: unknown) => ACCOUNT_ERRORS[e instanceof AccountError ? e.kind : 'failed']

export function Account() {
  const navigate = useNavigate()
  const { user, loaded, signOut, remove } = useAccount()
  const showToast = useUi((s) => s.showToast)
  const [asking, setAsking] = useState(false)

  // Not signed in (a link from before, or the session ended): this screen has nothing to show
  useEffect(() => {
    if (loaded && !user) navigate('/settings/sign-in', { replace: true })
  }, [loaded, user, navigate])
  if (!user) return null

  const leave = async (how: () => Promise<void>, done: string) => {
    try {
      await how()
      showToast(done)
      navigate('/settings', { replace: true })
    } catch (e) {
      setAsking(false)
      showToast(say(e))
    }
  }

  return (
    <StackScreen title="Account" withTabBar={false}>
      <Card variant="list" className="mt-16 overflow-hidden">
        <ListRow icon="user" iconTone="soft" label="Signed in as" title={<span className="break-words">{user.email}</span>} wrap />
      </Card>
      <div className="mt-16 flex flex-col gap-8">
        <Button full variant="secondary" onClick={() => leave(signOut, 'Signed out')}>
          Sign out
        </Button>
        <Button full variant="ghost" className="!text-status-waiting-text" onClick={() => setAsking(true)}>
          Delete account
        </Button>
      </div>
      <p className="mt-16 text-center text-body-s text-text-secondary">Signing out keeps your records on this phone.</p>
      <BottomSheet open={asking} onClose={() => setAsking(false)} label="Delete account">
        <div className="flex flex-col gap-16 pb-24">
          <p className="text-body text-text-primary">This deletes your account. Your records stay on this phone. This can’t be undone.</p>
          <div className="flex flex-col gap-8">
            <Button full className="!bg-status-waiting-dot" onClick={() => leave(remove, 'Account deleted')}>
              Delete account
            </Button>
            <Button full variant="secondary" onClick={() => setAsking(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </BottomSheet>
    </StackScreen>
  )
}
