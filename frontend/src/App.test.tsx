import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { act } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import api from './api/client'
import { AppearanceProvider } from './context/AppearanceContext'
import { AuthProvider } from './context/AuthContext'
import type { UserRole } from './types/auth'
import { setStoredUser, setToken } from './utils/tokenStorage'

const flags = vi.hoisted(() => ({ registration: true, demo: false }))
vi.mock('./config/featureFlags', () => ({
  get REGISTRATION_ENABLED() {
    return flags.registration
  },
  get DEMO_MODE() {
    return flags.demo
  },
  DEMO_ACCOUNTS: {
    adminEmail: 'admin@example.com',
    userEmail: 'alex@example.com',
    password: 'test',
  },
}))

const user = { id: 2, name: 'Alex Lee', email: 'alex@example.com', role: 'User' } as const
const asset = {
  id: 7,
  name: 'Acer',
  serialNumber: '0011',
  category: 'Monitor',
  imageUrl: null,
  status: 'CheckedOut',
  description: 'Reception',
  createdAt: '2025-01-03T10:00:00Z',
  activeCheckoutUserName: user.name,
  activeCheckoutDueAt: '2025-03-03T10:00:00Z',
  maintenanceByUserName: null,
}
const assignment = {
  id: 1,
  equipment: asset,
  user,
  checkedOutAt: '2025-03-01T10:00:00Z',
  dueAt: asset.activeCheckoutDueAt,
  returnedAt: null,
  note: 'HDMI cable included.',
}

const userData = { '/users/2': user, '/checkout/user/2': [], '/checkout': [] }

const availableDetails = {
  ...asset,
  status: 'Available',
  checkouts: [],
  canReturn: false,
  isCheckedOutByCurrentUser: false,
  totalCheckoutCount: 0,
}

let router: ReturnType<typeof createBrowserRouter>
function openApp(path: string, role?: UserRole, data: Record<string, unknown> = {}) {
  if (role) {
    setToken('test-token')
    setStoredUser(role === 'User' ? user : { ...user, id: 1, role, name: 'Admin' })
  }
  const responses: Record<string, unknown> = {
    '/equipment': [asset],
    '/users': [user],
    '/checkout/my': [assignment],
    ...data,
  }
  const get = vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (!responses[url]) throw new Error('Unexpected request to ' + url)
    return { data: structuredClone(responses[url]) }
  })
  window.history.replaceState(null, '', path)
  router = createBrowserRouter([{ path: '*', element: <App /> }])
  render(
    <AppearanceProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </AppearanceProvider>,
  )
  return get
}

beforeEach(() => {
  flags.registration = true
  flags.demo = false
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }))
  // jsdom does not implement native modal dialogs.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})

afterEach(() => {
  cleanup()
  router?.dispose()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('App navigation', () => {
  it('hides registration links and blocks the register route when disabled', async () => {
    flags.registration = false
    openApp('/en/register')
    await waitFor(() => expect(location.pathname).toBe('/en/login'))
    expect(document.querySelector('a[href="/en/register"]')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Demo admin' })).not.toBeInTheDocument()
  })

  it('uses the configured demo credentials with the normal login flow', async () => {
    flags.demo = true
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { user, token: 'session' } })
    openApp('/en/login')
    fireEvent.click(await screen.findByRole('button', { name: 'Demo user' }))
    await screen.findByRole('link', { name: 'Acer' })
    expect(post).toHaveBeenCalledWith('/auth/login', { email: user.email, password: 'test' })
    expect(location.pathname).toBe('/en/')
  })

  it('keeps the registration form usable after dismissing the demo notice', async () => {
    flags.demo = true
    openApp('/en/register')
    const notice = await screen.findByText(/automatically reset on server startup/)
    fireEvent.click(within(notice).getByRole('button', { name: 'Close' }))
    expect(notice).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create account' })).toBeEnabled()
  })

  it('finishes a registration once and opens the login page in the current language', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: { code: 'auth.registered' } })
    openApp('/en/register')
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: user.name } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: user.email } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    const message = await screen.findByText('Signed up successfully.')
    expect(screen.getByRole('button', { name: 'Create account' })).toBeDisabled()
    fireEvent.click(within(message).getByRole('button', { name: 'Close' }))
    fireEvent.click(screen.getByRole('button', { name: 'HU' }))
    await waitFor(() => expect(location.pathname).toBe('/hu/login'), { timeout: 3000 })
  })

  it('uses the stored language for a legacy link and keeps the filters', async () => {
    localStorage.setItem('asset-management-language', 'hu')
    openApp('/?search=Acer&dir=desc', 'Admin')
    await screen.findByRole('link', { name: 'Acer' })
    expect(location.pathname + location.search).toBe('/hu/?search=Acer&dir=desc')
    expect(document.documentElement.lang).toBe('hu')
  })

  it('sends a signed-out visitor to the localized login without loading protected data', async () => {
    const get = openApp('/hu/users/2')
    await waitFor(() => expect(location.pathname).toBe('/hu/login'))
    expect(get).not.toHaveBeenCalled()
  })

  it.each(['/users', '/users/2', '/all-checkouts'])(
    'blocks user access to %s before mounting the page',
    async (path) => {
      const get = openApp('/en' + path, 'User')
      await screen.findByRole('link', { name: 'Acer' })
      expect(location.search).toBe('?reason=forbidden')
      expect(get.mock.calls.map(([url]) => url)).toEqual(['/equipment', '/checkout/my'])
      expect(screen.queryByRole('button', { name: 'Add asset' })).not.toBeInTheDocument()
    },
  )

  it('keeps the access message closed while the user filters the list', async () => {
    openApp('/en/users', 'User')
    const message = await screen.findByText(/permission/)
    fireEvent.click(within(message).getByRole('button', { name: 'Close' }))
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Ac' } })
    await waitFor(() => expect(location.search).toContain('search=Ac'))
    expect(screen.queryByText(/permission/)).not.toBeInTheDocument()
  })

  it.each(['Profile', 'Settings'])('opens %s over the inventory from its address', async (name) => {
    openApp('/en/' + name.toLowerCase(), 'Admin')
    const panel = await screen.findByRole('dialog', { name })
    expect((await screen.findAllByText('Acer')).length).toBeGreaterThan(0)
    fireEvent.click(within(panel).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(location.pathname).toBe('/en/'))
    expect(screen.queryByRole('dialog', { name })).not.toBeInTheDocument()
  })

  it('closes the phone menu on an outside click and on Escape', async () => {
    openApp('/en/users', 'Admin', userData)
    const menu = await screen.findByRole('button', { name: 'Menu' })
    fireEvent.click(menu)
    expect(menu).toHaveAttribute('aria-expanded', 'true')
    fireEvent.mouseDown(document.body)
    expect(menu).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(menu)
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(menu).toHaveAttribute('aria-expanded', 'false')
  })

  it.each(['/en/all-checkouts', '/en/users/2'])(
    'marks an asset overdue on %s when its due date passes',
    async (path) => {
      vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
      try {
        const dueAt = new Date(Date.now() + 90000).toISOString()
        const checkouts = [{ ...assignment, dueAt }]
        openApp(path, 'Admin', {
          ...userData,
          '/checkout': checkouts,
          '/checkout/user/2': checkouts,
        })
        expect(await screen.findByRole('button', { name: '0 overdue' })).toBeVisible()
        act(() => vi.advanceTimersByTime(120000))
        expect(screen.getByRole('button', { name: '1 overdue' })).toBeVisible()
      } finally {
        vi.useRealTimers()
      }
    },
  )

  it('opens the login page when another tab signs out, even with unsaved edits', async () => {
    openApp('/en/users/2', 'Admin', userData)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Alex Smith' } })
    localStorage.clear()
    fireEvent(window, new StorageEvent('storage', { key: null }))
    await waitFor(() => expect(location.pathname).toBe('/en/login'))
    expect(screen.queryByRole('button', { name: 'Discard changes' })).not.toBeInTheDocument()
  })

  it('loads the new account when another tab signs in with it', async () => {
    const get = openApp('/en/', 'Admin')
    await screen.findByRole('link', { name: 'Acer' })
    setStoredUser(user)
    fireEvent(window, new StorageEvent('storage', { key: 'asset_management_user' }))
    await waitFor(() => expect(get).toHaveBeenCalledWith('/checkout/my'))
    expect(screen.queryByRole('button', { name: 'Add asset' })).not.toBeInTheDocument()
  })

  it('redirects an admin away from My assets before requesting personal assignments', async () => {
    const get = openApp('/en/my-items', 'Admin')
    await screen.findByRole('link', { name: 'Acer' })
    expect(location.pathname).toBe('/en/')
    expect(get).not.toHaveBeenCalledWith('/checkout/my')
  })

  it('keeps the filtered list mounted and refreshes it when an asset is returned', async () => {
    const details = {
      ...asset,
      checkouts: [],
      canReturn: true,
      isCheckedOutByCurrentUser: false,
      totalCheckoutCount: 1,
    }
    const equipment = [{ ...asset }]
    const get = openApp('/en/?search=Acer', 'Admin', {
      '/equipment/7': details,
      '/equipment': equipment,
    })
    const post = vi.spyOn(api, 'post').mockImplementation(async () => {
      equipment[0] = { ...asset, status: 'Available' }
      details.canReturn = false
      details.status = 'Available'
      return { data: { message: 'Returned' } }
    })
    const assetLink = await screen.findByRole('link', { name: 'Acer' })
    fireEvent.click(assetLink)
    const dialog = await screen.findByRole('dialog', { name: 'Details' })
    await within(dialog).findByRole('heading', { name: 'Return asset' })
    expect(assetLink).toBeInTheDocument()
    expect(get.mock.calls.filter(([url]) => url === '/equipment')).toHaveLength(1)
    fireEvent.submit(dialog.querySelector('form')!)
    await waitFor(() =>
      expect(document.querySelector('.data-list__row .status-cell')).toHaveTextContent('Available'),
    )
    expect(post).toHaveBeenCalledWith('/equipment/7/return', { note: undefined })
    expect(dialog).toBeInTheDocument()
    fireEvent.click(dialog.querySelector('.panel-close')!)
    await waitFor(() => expect(location.search).toBe('?search=Acer'))
    expect(get.mock.calls.filter(([url]) => url === '/equipment')).toHaveLength(2)
  })

  it('uses active assignment IDs when two people have the same name', async () => {
    const other = { ...asset, id: 8, name: 'Dell', serialNumber: '0088' }
    openApp('/en/?status=CheckedOut&warning=overdue', 'User', {
      '/equipment': [asset, other],
      '/checkout/my': [
        assignment,
        { ...assignment, equipment: other, returnedAt: assignment.dueAt },
      ],
    })
    await screen.findByRole('link', { name: 'Dell' })
    const rows = screen.getAllByRole('article')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('You')
    expect(rows[0].querySelector('time')).toBeInTheDocument()
    expect(rows[1]).toHaveTextContent(user.name)
    expect(rows[1].querySelector('time')).toBeNull()
    expect(screen.queryByText(/days late/)).not.toBeInTheDocument()
  })

  it('keeps the inventory usable when personal history fails to load', async () => {
    const get = openApp('/en/', 'User', { '/checkout/my': null })
    await screen.findByRole('link', { name: 'Acer' })
    expect(get).toHaveBeenCalledWith('/checkout/my')
    expect(screen.getByRole('article')).toHaveTextContent(user.name)
    expect(screen.getByRole('article').querySelector('time')).toBeNull()
  })

  it('asks before dropping an unsaved asset and ignores changes that were undone', async () => {
    openApp('/en/', 'Admin')
    fireEvent.click(await screen.findByRole('button', { name: 'Add asset' }))
    const panel = screen.getByRole('dialog')
    const name = within(panel).getByLabelText('Name')
    const cancel = within(panel).getByRole('button', { name: 'Cancel' })
    fireEvent.change(name, { target: { value: 'Laptop' } })
    fireEvent.click(cancel)
    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }))
    expect(name).toHaveValue('Laptop')
    fireEvent.change(name, { target: { value: '' } })
    fireEvent.click(cancel)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('asks only once before signing out with an unsaved asset', async () => {
    openApp('/en/', 'Admin')
    fireEvent.click(await screen.findByRole('button', { name: 'Add asset' }))
    fireEvent.change(within(screen.getByRole('dialog')).getByLabelText('Name'), {
      target: { value: 'Laptop' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Open user menu' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }))
    await waitFor(() => expect(location.pathname).toBe('/en/login'))
    expect(screen.queryByRole('button', { name: 'Keep editing' })).not.toBeInTheDocument()
  })

  it('keeps an unsaved asset without asking when the language changes', async () => {
    openApp('/en/', 'Admin')
    fireEvent.click(await screen.findByRole('button', { name: 'Add asset' }))
    const name = within(screen.getByRole('dialog')).getByLabelText('Name')
    fireEvent.change(name, { target: { value: 'Laptop' } })
    fireEvent.click(screen.getByRole('button', { name: 'HU' }))
    await waitFor(() => expect(location.pathname).toBe('/hu/'))
    expect(screen.queryAllByRole('dialog')).toHaveLength(1)
    expect(name).toHaveValue('Laptop')
  })

  it('keeps the create form usable when a save fails on an empty inventory', async () => {
    openApp('/en/', 'Admin', { '/equipment': [] })
    vi.spyOn(api, 'post').mockRejectedValue(new Error('Unavailable'))
    fireEvent.click(await screen.findByRole('button', { name: 'Add asset' }))
    const name = within(screen.getByRole('dialog')).getByLabelText('Name')
    fireEvent.change(name, { target: { value: 'Laptop' } })
    fireEvent.submit(name.closest('form')!)
    await screen.findByText('Could not create the asset.')
    expect(name).toHaveValue('Laptop')

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Add asset' }))
    expect(screen.queryByText('Could not create the asset.')).not.toBeInTheDocument()
  })

  it('ignores an older list response that arrives after a newer one', async () => {
    const first = { ...asset, status: 'Available' }
    const second = { ...first, id: 8, name: 'Dell' }
    const get = openApp('/en/', 'Admin', { '/equipment': [first, second] })
    vi.spyOn(api, 'post').mockResolvedValue({ data: {} })
    await screen.findByRole('link', { name: 'Dell' })
    const answers: ((response: unknown) => void)[] = []
    get.mockImplementation(() => new Promise((resolve) => answers.push(resolve)))
    for (const index of [0, 1]) {
      const buttons = screen.getAllByRole('button', { name: 'Move to maintenance', hidden: true })
      fireEvent.click(buttons[index])
      await waitFor(() => expect(answers).toHaveLength(index + 1))
    }

    const statuses = () =>
      [...document.querySelectorAll('.data-list__row .status-cell')].map((cell) => cell.textContent)
    const moved = { status: 'Maintenance' }
    answers[1]({ data: [{ ...first, ...moved }, { ...second, ...moved }] })
    await waitFor(() => expect(statuses()[1]).toContain('In maintenance'))
    await act(async () => answers[0]({ data: [{ ...first, ...moved }, second] }))
    expect(statuses()[1]).toContain('In maintenance')
  })

  it('saves an image that is still being read and keeps it out of the next form', async () => {
    const reader = { result: 'data:image/png;base64,AA==', onload: () => {}, readAsDataURL() {} }
    vi.stubGlobal('FileReader', function () {
      return reader
    })
    openApp('/en/', 'Admin')
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} })
    fireEvent.click(await screen.findByRole('button', { name: 'Add asset' }))
    const image = new File(['x'], 'laptop.png', { type: 'image/png' })
    const form = screen.getByRole('dialog').querySelector('form')!
    fireEvent.change(form.querySelector('input[type=file]')!, { target: { files: [image] } })
    fireEvent.submit(form)
    fireEvent.click(await screen.findByRole('button', { name: 'Add asset' }))
    await act(async () => reader.onload())
    expect((post.mock.calls[0][1] as FormData).get('image')).toBeInstanceOf(File)
    expect(screen.getByText('Choose image')).toBeInTheDocument()
  })

  it('blocks every asset action while an assignment is saved and when the reload fails', async () => {
    const get = openApp('/en/equipment/7', 'Admin', { '/equipment/7': availableDetails })
    let finish: (response: unknown) => void = () => {}
    vi.spyOn(api, 'post').mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const confirm = await screen.findByRole('button', { name: 'Confirm' })
    await waitFor(() => expect(confirm).toBeEnabled())
    fireEvent.click(confirm)
    expect(screen.getByRole('button', { name: 'Move to maintenance' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled()

    get.mockRejectedValue(new Error('Unavailable'))
    finish({ data: { code: 'equipment.assigned' } })
    await screen.findByText(/The change was saved/)
    expect(screen.getByText('Asset assigned successfully.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirm' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Move to maintenance' })).not.toBeInTheDocument()
  })

  it('reports a failed user list instead of an empty one', async () => {
    openApp('/en/equipment/7', 'Admin', { '/equipment/7': availableDetails, '/users': null })
    const select = await screen.findByLabelText('User')
    await waitFor(() => expect(select).toHaveTextContent('Could not load users.'))
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled()
  })

  it('keeps unsaved user edits when the language changes', async () => {
    const get = openApp('/en/users/2', 'Admin', userData)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    const name = screen.getByLabelText('Name')
    fireEvent.change(name, { target: { value: 'Alex Smith' } })
    fireEvent.click(screen.getByRole('button', { name: 'HU' }))
    await waitFor(() => expect(location.pathname).toBe('/hu/users/2'))
    expect(name).toHaveValue('Alex Smith')
    expect(get.mock.calls.filter(([url]) => url === '/users/2')).toHaveLength(1)
  })

  it('refreshes the list and confirms when a user is deleted from the panel', async () => {
    const other = { ...user, id: 3, name: 'Kim Park', email: 'kim@example.com' }
    const users = [user, other]
    openApp('/en/users', 'Admin', { ...userData, '/users': users })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(api, 'delete').mockImplementation(async () => {
      users.shift()
      return { data: { code: 'user.deleted' } }
    })
    fireEvent.click(await screen.findByRole('link', { name: user.name }))
    const panel = await screen.findByRole('dialog')
    fireEvent.click(await within(panel).findByRole('button', { name: 'Edit' }))
    fireEvent.change(within(panel).getByLabelText('Name'), { target: { value: 'Alex Smith' } })
    fireEvent.click(within(panel).getByRole('button', { name: 'Delete user' }))
    await screen.findByText('User and related records deleted.')
    await screen.findByRole('link', { name: other.name })
    expect(screen.queryByRole('link', { name: user.name })).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('drops discarded user edits when a panel opens over the page', async () => {
    openApp('/en/users/2', 'Admin', userData)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Alex Smith' } })
    fireEvent.click(screen.getByRole('button', { name: 'Open user menu' }))
    fireEvent.click(screen.getByRole('link', { name: /Profile/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }))
    const panel = await screen.findByRole('dialog', { name: 'Profile' })
    fireEvent.click(panel.querySelector('.panel-close')!)
    await waitFor(() => expect(location.pathname).toBe('/en/users/2'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByDisplayValue('Alex Smith')).not.toBeInTheDocument()
  })
})
